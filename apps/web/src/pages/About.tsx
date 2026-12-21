import { Link } from 'react-router-dom';
import { ShieldCheck, Handshake, Eye, Wrench } from 'lucide-react';
import { useSettings } from '../App';

export default function About() {
  const settings = useSettings();
  return (
    <div>
      <section className="bg-surface/40 border-b border-line/10 py-16 text-ink">
        <div className="container-x max-w-3xl">
          <p className="eyebrow text-accent">من نحن</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-snug">معرض بيبيع بصراحة، ويشرح كل حاجة قبل ما تدفع</h1>
          <p className="mt-5 leading-8 text-muted">{settings?.about || 'معرض هادي سليم متخصص في بيع وشراء السيارات. بنختار كل عربية بعناية، بنفحصها فحص فني كامل، وبنكتب حالة كل جزء منها بصراحة قبل ما تعرض للبيع.'}</p>
        </div>
      </section>
      <section className="container-x grid gap-6 py-16 md:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: <ShieldCheck className="h-6 w-6" />, t: 'الأمانة أولًا', d: 'لو العربية فيها حاجة، بنقولها قبل ما تسأل.' },
          { icon: <Eye className="h-6 w-6" />, t: 'شفافية كاملة', d: 'تقرير حالة مكتوب لكل عربية، بدون تجميل.' },
          { icon: <Wrench className="h-6 w-6" />, t: 'فحص فني', d: 'فحص موتور وفتيس وشاسيه وكهرباء قبل العرض.' },
          { icon: <Handshake className="h-6 w-6" />, t: 'علاقة طويلة', d: 'بنساعدك بعد البيع في الأوراق والترخيص.' },
        ].map((v) => (
          <div key={v.t} className="card p-6">
            <span className="grid h-12 w-12 place-items-center rounded-xl border border-accent/25 text-accent">{v.icon}</span>
            <p className="mt-4 font-bold">{v.t}</p>
            <p className="mt-2 text-sm leading-7 text-muted">{v.d}</p>
          </div>
        ))}
      </section>
      <section className="container-x pb-20">
        <div className="rounded-3xl bg-surface/60 border border-line/10 p-10 text-center">
          <h2 className="font-display text-3xl">تعالى شوف بنفسك</h2>
          <p className="mt-2 text-sm text-muted">المعرض مفتوح {settings?.workingHours || 'السبت – الخميس من ١٠ ص لـ ٨ م'}.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/cars" className="btn-accent">تصفح السيارات</Link>
            <Link to="/contact" className="btn-ghost">العنوان والمواعيد</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
