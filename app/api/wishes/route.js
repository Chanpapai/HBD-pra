import { createHash, randomUUID } from 'crypto';
import { db } from '../../../lib/db';
export const dynamic = 'force-dynamic';
const fail = (error, status = 400) => Response.json({ error }, { status });

function imageType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (b.subarray(0, 4).toString('hex') === '89504e47') return ['png', 'image/png'];
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return ['webp', 'image/webp'];
}

export async function GET() {
  const s = db();
  const { data, error } = await s.from('wishes').select('id,name,message,image_path,created_at')
    .eq('hidden', false).order('created_at', { ascending: false }).limit(100);
  if (error) return fail('โหลดคำอวยพรไม่สำเร็จ', 500);
  const wishes = await Promise.all(data.map(async ({ image_path, ...w }) => ({
    ...w,
    image: image_path ? (await s.storage.from('wish-images').createSignedUrl(image_path, 3600)).data?.signedUrl : null,
  })));
  return Response.json({ wishes });
}

export async function POST(req) {
  const f = await req.formData().catch(() => null);
  if (!f || f.get('website')) return fail('ส่งไม่สำเร็จ');
  const message = String(f.get('message') || '').trim();
  const name = f.get('anonymous') === '1' ? 'Anonymous' : String(f.get('name') || '').trim();
  if (!message || message.length > 1000) return fail('เขียนข้อความ 1–1000 ตัวอักษร');
  if (!name || name.length > 40) return fail('ใส่ชื่อไม่เกิน 40 ตัวอักษร');

  const s = db();
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim();
  const ip_hash = createHash('sha256').update(ip + process.env.SUPABASE_SERVICE_ROLE_KEY).digest('hex');
  const since = new Date(Date.now() - 600000).toISOString();
  const { count, error: countError } = await s.from('wishes').select('id', { count: 'exact', head: true })
    .eq('ip_hash', ip_hash).gte('created_at', since);
  if (countError) return fail('ระบบขัดข้อง ลองใหม่อีกครั้ง', 500);
  if (count >= 5) return fail('ส่งถี่เกินไป รอ 10 นาทีแล้วลองใหม่', 429);

  let image_path = null;
  const file = f.get('image');
  if (file && file.size) {
    if (file.size > 4 * 1024 * 1024) return fail('รูปต้องไม่เกิน 4MB');
    const bytes = Buffer.from(await file.arrayBuffer());
    const type = imageType(bytes);
    if (!type) return fail('รองรับเฉพาะ JPG, PNG, WEBP');
    image_path = `${randomUUID()}.${type[0]}`;
    const { error } = await s.storage.from('wish-images').upload(image_path, bytes, { contentType: type[1] });
    if (error) return fail('อัปโหลดรูปไม่สำเร็จ', 500);
  }
  const { error } = await s.from('wishes').insert({ name, message, image_path, ip_hash });
  if (error) return fail('บันทึกไม่สำเร็จ', 500);
  return Response.json({ ok: true });
}
