// Model documentation. Rendering: SSG (public and it rarely changes).
import Icon from "@/components/Icons";
import { dataset, models } from "@/lib/projectInfo";

export const metadata = { title: "Model documentation - MedDetect" };

const cnn = [
  "Five convolutional blocks (32, 64, 128, 256 and 256 filters), each with two convolutions",
  "Batch normalization and ReLU activation after every convolution",
  "Max pooling at the end of each block",
  "Global average pooling instead of a large flatten layer",
  "Dropout (0.4) before the classifier",
  "A 112-output classification layer",
  "2,382,672 parameters, trained from scratch for 50 epochs",
];
const effnet = [
  "MBConv blocks: an inverted bottleneck that expands, filters and compresses the features",
  "Depthwise convolutions, which filter each channel separately and cost far fewer operations",
  "Squeeze-and-excitation: the network learns which channels matter for each image",
  "Skip connections that carry features around a block",
  "Weights pretrained on ImageNet, then fine-tuned on our tablets (3 epochs with the base frozen, then 27 epochs of full fine-tuning)",
  "A new 112-output classification layer",
  "4,151,020 parameters, 30 epochs",
];
const steps = [
  ["Crop", "Every labelled tablet is cut out with a 15% margin and padded to a square."],
  ["Clean", "Blank images, exact duplicates and training images that nearly copy a validation or test image are removed."],
  ["Resize", "Images are 224 x 224 RGB."],
  ["Normalise", "Pixel values are scaled to 0 to 1, then standardised per colour channel with each model's mean and standard deviation."],
];

function Spec({ title, items }) {
  return (
    <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
      <h3 className="text-lg font-bold text-brand-900">{title}</h3>
      <ul className="mt-4 space-y-2.5 text-sm">
        {items.map((t) => (
          <li key={t} className="flex gap-2.5"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />{t}</li>
        ))}
      </ul>
    </div>
  );
}

export default function ModelsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-600">Model documentation</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-brand-900">Comparative study of deep learning models for medicine identification</h1>
        <p className="mt-3 max-w-3xl text-muted">
          Identifying a single tablet after it has left its packaging is difficult. We trained and compared two image classifiers
          that sort a tablet photo into one of {dataset.classes} medicine classes.
        </p>
      </header>

      <section className="grid gap-5 lg:grid-cols-2">
        <Spec title="Custom CNN" items={cnn} />
        <Spec title="EfficientNet-B0" items={effnet} />
      </section>

      <section>
        <h2 className="text-2xl font-bold text-brand-900">Comparison</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-white shadow-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-brand-50 text-muted">
              <tr>{["Model", "Architecture", "Parameters", "Accuracy", "Precision", "Recall", "F1-score", "GMACs", "Epochs"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody>
              {models.map((m, i) => (
                <tr key={m.name} className="border-t border-line">
                  <td className="px-4 py-3 font-semibold">{m.name}{i === 1 && <span className="ml-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs text-brand-800">selected</span>}</td>
                  <td className="px-4 py-3">{i ? "MBConv + SE, pretrained" : "5 conv blocks, from scratch"}</td>
                  <td className="px-4 py-3">{m.params.toLocaleString("en-US")}</td>
                  <td className="px-4 py-3">{m.accuracy}%</td><td className="px-4 py-3">{m.precision}%</td>
                  <td className="px-4 py-3">{m.recall}%</td><td className="px-4 py-3">{m.f1}%</td>
                  <td className="px-4 py-3">{m.gmacs}</td><td className="px-4 py-3">{m.epochs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-2xl bg-brand-50 p-6">
        <h2 className="text-2xl font-bold text-brand-900">Why EfficientNet-B0 was selected</h2>
        <ul className="mt-3 list-inside list-disc space-y-1.5 text-sm">
          <li>It reached 98.66% test accuracy, about 18 points above the Custom CNN (80.51%).</li>
          <li>It needs 0.39 GMACs per image against 2.82 for the Custom CNN, so inference is much cheaper.</li>
          <li>It converged in 30 epochs instead of 50, because it starts from ImageNet features.</li>
          <li>Its weights are the ones used for every prediction in this application. The Custom CNN stays available for comparison.</li>
        </ul>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="text-xl font-bold text-brand-900">Dataset</h2>
          <p className="mt-2 text-sm text-muted">
            {dataset.name} from Kaggle: {dataset.original.toLocaleString("en-US")} original images, {dataset.cleaned.toLocaleString("en-US")} after preprocessing,
            {" "}{dataset.classes} classes. Split into {dataset.split.train.toLocaleString("en-US")} training, {dataset.split.validation} validation and {dataset.split.test} test images.
          </p>
          <ol className="mt-4 space-y-2 text-sm">
            {steps.map(([t, d], i) => <li key={t}><b>{i + 1}. {t}.</b> {d}</li>)}
          </ol>
        </div>
        <div className="rounded-2xl border border-line bg-white p-6 shadow-card">
          <h2 className="text-xl font-bold text-brand-900">Experimental setup</h2>
          <ul className="mt-2 space-y-2 text-sm">
            <li>EfficientNet-B0 was trained with AdamW, a cosine learning-rate schedule and label smoothing (0.1).</li>
            <li>EfficientNet-B0 was fine-tuned with augmentation (random rotation, a small zoom, brightness and contrast changes).</li>
            <li>The Custom CNN was trained without augmentation. Strong augmentation (rotation, mirroring, zoom 0.8 to 1.25) lowered its test accuracy to 53.42%.</li>
            <li>Training on a GPU was 39.2 times faster than on a CPU.</li>
            <li>All scores come from the held-out test set, which the models never saw during training.</li>
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-warning/30 bg-amber-50 p-6">
        <h2 className="text-xl font-bold text-warning">Limitations</h2>
        <ul className="mt-2 list-inside list-disc space-y-1.5 text-sm text-ink">
          <li>The model only knows {dataset.classes} medicines. Any other tablet will still be matched to one of them.</li>
          <li>The test photos resemble the training photos. Ordinary phone photos with other backgrounds and lighting will probably score lower.</li>
          <li>The model identifies one tablet in a picture that you frame. It does not search a photo for tablets.</li>
          <li>The output is an AI estimate. It is not medical advice and must never be the only reason to take a medicine.</li>
        </ul>
      </section>
    </div>
  );
}
