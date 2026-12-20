// Public landing page. Rendering: SSG (static content, fastest to load, good for search engines).
import Button from "@/components/Button";
import Icon from "@/components/Icons";
import { dataset, models, samples } from "@/lib/projectInfo";

const steps = [
  { icon: "upload", title: "Upload a photo", text: "Add a picture of one tablet (JPG or PNG). Zoom in so the tablet fills the frame." },
  { icon: "layers", title: "Prepare the image", text: "The same steps as in training: pad to a square, resize to 224 x 224, normalise the colours." },
  { icon: "cpu", title: "Neural network inference", text: "EfficientNet-B0, fine-tuned on OGYEIv2, scores all 112 medicine classes." },
  { icon: "chart", title: "Read the result", text: "See the three most likely medicines with confidence scores and a warning when the model is unsure." },
];

const features = [
  { icon: "pill", title: "112 medicine classes", text: "Trained on the OGYEIv2 tablet dataset from Kaggle." },
  { icon: "cpu", title: "Two architectures", text: "A Custom CNN and a fine-tuned EfficientNet-B0, documented side by side." },
  { icon: "shield", title: "Secure by design", text: "JWT login, hashed passwords, user and admin roles." },
  { icon: "history", title: "Prediction history", text: "Every identification is saved to your account in MongoDB." },
  { icon: "chart", title: "Live analytics", text: "Confusion matrix, ROC curve and activity charts from the API." },
  { icon: "alert", title: "Honest uncertainty", text: "A configurable low-confidence warning. Results are estimates, not medical advice." },
];

export default function HomePage() {
  const { split } = dataset;
  const total = split.train + split.validation + split.test;
  const [cnn, effnet] = models;
  return (
    <>
      {/* hero */}
      <section className="hero-bg text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-brand-200">
              <Icon name="pill" className="h-3.5 w-3.5" /> AI-powered medicine identification
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Identify a tablet from a single photo.</h1>
            <p className="mt-5 max-w-xl text-lg text-brand-100/90">
              MedDetect compares your photo with {dataset.classes} medicines using deep learning and shows the closest matches
              with honest confidence scores.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button href="/register" variant="light" size="lg">Get started</Button>
              <Button href="/login" variant="outlineLight" size="lg">Log in</Button>
            </div>
            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 text-center">
              {[[`${effnet.accuracy}%`, "test accuracy"], [dataset.classes, "medicines"], [dataset.cleaned.toLocaleString("en-US"), "images"]].map(([v, l]) => (
                <div key={l} className="rounded-xl border border-white/15 bg-white/10 p-3">
                  <dt className="text-2xl font-bold">{v}</dt><dd className="text-xs text-brand-200">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <ul className="grid grid-cols-3 gap-3">
            {samples.slice(0, 6).map((s, i) => (
              <li key={s.file} className="overflow-hidden rounded-2xl border border-white/20 bg-white/10 p-2 backdrop-blur">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/samples/${s.file}`} alt={s.label} className="aspect-square w-full rounded-xl bg-black object-cover" />
                <p className="mt-2 truncate text-center text-xs font-medium text-brand-100">{s.label}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* how it works */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold tracking-tight text-brand-900">How it works</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-muted">Identifying a loose tablet is hard once it has left its packaging. MedDetect uses computer vision to narrow it down.</p>
        <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="relative rounded-2xl border border-line bg-white p-6 shadow-card">
              <span className="absolute right-5 top-4 text-4xl font-bold text-brand-100">{i + 1}</span>
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-100 text-brand-700"><Icon name={s.icon} /></span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* features */}
      <section className="bg-brand-50 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold tracking-tight text-brand-900">Key features</h2>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <li key={f.title} className="flex gap-4 rounded-2xl bg-white p-5 shadow-card">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-white"><Icon name={f.icon} className="h-5 w-5" /></span>
                <div><h3 className="font-semibold">{f.title}</h3><p className="mt-1 text-sm text-muted">{f.text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* dataset */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-brand-900">The dataset</h2>
            <p className="mt-3 text-muted">
              {dataset.name} (Kaggle) holds {dataset.original.toLocaleString("en-US")} photographs of tablets. After cropping every tablet
              and removing blank, duplicate and near-duplicate images, {dataset.cleaned.toLocaleString("en-US")} images in {dataset.classes} classes remain.
            </p>
            <a href={dataset.source} className="mt-3 inline-block text-sm font-semibold text-brand-700 hover:underline">View on Kaggle</a>
          </div>
          <div>
            <p className="text-sm font-semibold text-ink">Train / validation / test split</p>
            <div className="mt-3 flex h-4 overflow-hidden rounded-full" role="img" aria-label="Dataset split">
              <div className="bg-brand-800" style={{ width: `${(split.train / total) * 100}%` }} />
              <div className="bg-brand-400" style={{ width: `${(split.validation / total) * 100}%` }} />
              <div className="bg-mulberry" style={{ width: `${(split.test / total) * 100}%` }} />
            </div>
            <ul className="mt-3 grid grid-cols-3 gap-3 text-sm">
              <li><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-brand-800" />Train <b>{split.train.toLocaleString("en-US")}</b></li>
              <li><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-brand-400" />Validation <b>{split.validation}</b></li>
              <li><span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full bg-mulberry" />Test <b>{split.test}</b></li>
            </ul>
          </div>
        </div>
      </section>

      {/* comparison */}
      <section className="bg-brand-900 py-16 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <h2 className="text-center text-3xl font-bold tracking-tight">Custom CNN vs EfficientNet-B0</h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-brand-200">Results on the {split.test} test images, from our Deep Learning project report. EfficientNet-B0 is the model used for predictions.</p>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            {[cnn, effnet].map((m, i) => (
              <div key={m.name} className={`rounded-2xl p-6 ${i ? "bg-white text-ink" : "border border-white/20 bg-white/5"}`}>
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold">{m.name}</h3>
                  {i === 1 && <span className="rounded-full bg-brand-700 px-3 py-1 text-xs font-semibold text-white">Recommended</span>}
                </div>
                <p className={`mt-4 text-5xl font-bold ${i ? "text-brand-700" : ""}`}>{m.accuracy}%</p>
                <p className={`text-sm ${i ? "text-muted" : "text-brand-200"}`}>test accuracy</p>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div><dt className={i ? "text-muted" : "text-brand-200"}>F1-score</dt><dd className="font-semibold">{m.f1}%</dd></div>
                  <div><dt className={i ? "text-muted" : "text-brand-200"}>Parameters</dt><dd className="font-semibold">{m.params.toLocaleString("en-US")}</dd></div>
                  <div><dt className={i ? "text-muted" : "text-brand-200"}>GMACs per image</dt><dd className="font-semibold">{m.gmacs}</dd></div>
                  <div><dt className={i ? "text-muted" : "text-brand-200"}>Training epochs</dt><dd className="font-semibold">{m.epochs}</dd></div>
                </dl>
              </div>
            ))}
          </div>
          <div className="mt-8 flex justify-center gap-3">
            <Button href="/models" variant="light">Model documentation</Button>
            <Button href="/performance" variant="outlineLight">Live performance charts</Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-brand-900">Try it yourself</h2>
        <p className="mt-2 text-muted">Create a free account and identify your first tablet in under a minute.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Button href="/register" size="lg">Create account</Button>
          <Button href="/login" variant="secondary" size="lg">Log in</Button>
        </div>
      </section>
    </>
  );
}
