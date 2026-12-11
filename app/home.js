'use client';
import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';

export default function Home({ serverNow, target }) {
  const [left, setLeft] = useState(target - serverNow);
  const [wishes, setWishes] = useState(null);
  const [anon, setAnon] = useState(false);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const start = performance.now();
    const t = setInterval(() => setLeft(target - serverNow - (performance.now() - start)), 500);
    return () => clearInterval(t);
  }, [serverNow, target]);

  const load = () => fetch('/api/wishes').then(r => r.ok ? r.json() : Promise.reject())
    .then(d => setWishes(d.wishes)).catch(() => setStatus('โหลดคำอวยพรไม่สำเร็จ ลองรีเฟรชหน้า'));
  useEffect(() => { load(); }, []);

  async function send(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true); setStatus('กำลังส่ง…');
    try {
      const r = await fetch('/api/wishes', { method: 'POST', body: new FormData(form) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      form.reset(); setAnon(false); setStatus('ส่งคำอวยพรแล้ว'); load();
    } catch (err) { setStatus(err.message || 'ส่งไม่สำเร็จ'); }
    setBusy(false);
  }

  const s = Math.max(0, Math.floor(left / 1000));
  const parts = [[Math.floor(s / 86400), 'วัน'], [Math.floor(s / 3600) % 24, 'ชั่วโมง'], [Math.floor(s / 60) % 60, 'นาที'], [s % 60, 'วินาที']];
  return (
    <main>
      <div className="sky" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${i * 0.9}s` }} />)}
      </div>
      <header>
        <h1>Happy Birthday<b>Pla</b></h1>
        <p>18 December</p>
        {left > 0 ? <>
          <p>อีกไม่นานก็ถึงวันพิเศษแล้ว</p>
          <div className="count">{parts.map(([n, l]) => <span key={l}><strong>{n}</strong>{l}</span>)}</div>
        </> : <p className="today">สุขสันต์วันเกิดนะปลา</p>}
        <a href="#write">เขียนคำอวยพร</a>
      </header>
      <form id="write" onSubmit={send}>
        <h2>เขียนถึงปลา</h2>
        <label className="row"><input type="checkbox" name="anonymous" value="1" checked={anon} onChange={e => setAnon(e.target.checked)} />ไม่ระบุตัวตน</label>
        {!anon && <input name="name" placeholder="ชื่อหรือชื่อเล่น" maxLength={40} required />}
        <textarea name="message" placeholder="คำอวยพร" rows={5} maxLength={1000} required />
        <label>แนบรูป (ไม่เกิน 4MB)<input type="file" name="image" accept="image/jpeg,image/png,image/webp" /></label>
        <input className="trap" name="website" tabIndex={-1} autoComplete="off" />
        <button disabled={busy}><Send size={18} />ส่งคำอวยพร</button>
        <p role="status">{status}</p>
      </form>
      <section>
        {wishes?.length === 0 && <p>ยังไม่มีคำอวยพร มาเป็นคนแรกกัน</p>}
        {wishes?.map(w => <article key={w.id}>
          {w.image && <a href={w.image} target="_blank"><img src={w.image} alt={`รูปจาก ${w.name}`} loading="lazy" /></a>}
          <p>{w.message}</p><footer>จาก {w.name}</footer>
        </article>)}
      </section>
    </main>
  );
}
