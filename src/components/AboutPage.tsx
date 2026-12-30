import React from 'react';
import { ArrowLeft, BookOpen, ExternalLink, FileText, Info, Scale, ShieldAlert } from 'lucide-react';

interface AboutPageProps {
  onClose: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-slate-950/98 text-slate-100 backdrop-blur-xl overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800/90 bg-slate-950/90 px-6 py-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
            <Info className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-100">
              About, Credits &amp; Licences
            </h1>
            <p className="text-xs text-slate-400">
              Z-Anatomy 3D Clinical Atlas — Open-Source Anatomical Study Viewer
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-100 transition hover:border-cyan-500/50 hover:bg-slate-800 hover:text-cyan-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to 3D Viewer
        </button>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-3xl space-y-6 px-6 py-8">
        {/* Clinical Review Notice */}
        <section className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-amber-200">
                Educational Use &amp; Review Status
              </h2>
              <p className="text-xs leading-relaxed text-amber-100/85">
                This application is an educational 3D anatomy study tool and is not intended for
                clinical diagnosis or treatment. Anatomical definitions and terminology labeled{' '}
                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 font-medium text-amber-200">
                  Not yet reviewed
                </span>{' '}
                were extracted automatically from open-source reference datasets and have not yet
                undergone independent medical editorial review.
              </p>
            </div>
          </div>
        </section>

        {/* 3D Model Credits & Licences */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Scale className="h-4 w-4 text-cyan-400" />
            3D Anatomical Model Credits &amp; Licences
          </div>

          <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-900/60">
            {/* Z-Anatomy */}
            <div className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Z-Anatomy — Open-Source 3D Human Anatomy Atlas
                </h3>
                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200">
                  CC BY-SA 4.0
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                The male 3D anatomical layers (Skeletal, Muscular, Visceral Organs, Nervous System
                &amp; Sense Organs, and Cardiovascular System) are derived from{' '}
                <strong>Z-Anatomy</strong>, created by <strong>Gauthier Kervyn</strong> and the
                Z-Anatomy open-source community. The restored Male Muscular layer (
                <code>public/models/male/muscles.glb</code>, 659 anatomical structures) was
                processed from Z-Anatomy&apos;s <code>4: Muscular system</code> with clinical
                crimson/ivory Principled BSDF materials and 24 opaque outer enveloping fascia
                sleeves omitted for direct superficial muscle inspection.
              </p>
              <p className="text-xs leading-relaxed text-slate-400">
                3D meshes and anatomical scene data are licensed under the{' '}
                <strong>Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)</strong>{' '}
                licence. Z-Anatomy Blender add-on scripts are licensed under the{' '}
                <strong>GNU General Public License v3.0 (GPL-3.0)</strong>. Any derivatives of the
                3D anatomical meshes must provide attribution and be shared under the same licence.
              </p>
              <div className="pt-1 flex flex-wrap gap-4 text-xs">
                <a
                  href="https://www.z-anatomy.com/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                >
                  z-anatomy.com <ExternalLink className="h-3 w-3" />
                </a>
                <a
                  href="https://creativecommons.org/licenses/by-sa/4.0/"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                >
                  CC BY-SA 4.0 Licence <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* BodyParts3D */}
            <div className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  BodyParts3D / Anatomography (Upstream Source)
                </h3>
                <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                  CC BY-SA 2.1 JP
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                Z-Anatomy builds upon <strong>BodyParts3D</strong>, created by{' '}
                <strong>The Database Center for Life Science (DBCLS)</strong>, University of Tokyo,
                licensed under <strong>Creative Commons Attribution-ShareAlike 2.1 Japan</strong>.
              </p>
            </div>

            {/* Realistic Male Outer Character Skin */}
            <div className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Male Outer Skin Model
                </h3>
                <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
                  User-Supplied Asset
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                The Male outer skin layer (<code>public/models/male/skin.glb</code>) is aligned
                from the uploaded <em>Realistic Male Character</em> 3D model to match the
                Z-Anatomy skeletal, muscular, visceral, nervous, and cardiovascular layers. Verify
                upstream asset licence terms before redistribution.
              </p>
            </div>

            {/* Female Anatomical Model */}
            <div className="p-5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-100">
                  Female Reproductive, Urinary &amp; Outer Skin Model
                </h3>
                <span className="rounded-full border border-cyan-500/30 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-medium text-cyan-200">
                  User-Supplied Asset
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                The Female outer skin (<code>public/models/female/skin.glb</code>) and Female
                reproductive &amp; urinary organs (uterus, ovaries, uterine tubes, bladder, kidneys,
                ureters, and suprarenal glands merged into <code>public/models/female/organs.glb</code>)
                are aligned from the uploaded <em>Female Reproductive &amp; Urinary Systems</em> 3D
                model alongside Z-Anatomy&apos;s skeletal, muscular, visceral, nervous, and
                cardiovascular layers. Verify upstream asset licence terms before redistribution.
              </p>
            </div>
          </div>
        </section>

        {/* Terminology & Text Credits */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <BookOpen className="h-4 w-4 text-cyan-400" />
            Terminology &amp; Educational Text Sources
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-2">
            <p className="text-xs leading-relaxed text-slate-300">
              Anatomical naming conventions follow{' '}
              <strong>Terminologia Anatomica (TA2)</strong> published by the Federative
              International Programme for Anatomical Terminology (FIPAT). Descriptive notes are
              sourced from Z-Anatomy&apos;s embedded anatomical text datablocks (derived from
              Wikipedia articles under <strong>CC BY-SA 3.0 / 4.0</strong>) and are marked{' '}
              <strong>Not yet reviewed</strong> until clinically audited.
            </p>
          </div>
        </section>

        {/* Software Licences */}
        <section className="space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <FileText className="h-4 w-4 text-cyan-400" />
            Open-Source Software Libraries
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {[
              { name: 'Three.js', licence: 'MIT Licence', role: 'WebGL 3D rendering engine' },
              { name: 'React Three Fiber & Drei', licence: 'MIT Licence', role: 'React renderer & 3D helpers' },
              { name: 'Google Draco', licence: 'Apache 2.0 Licence', role: '3D mesh compression & WASM decoder' },
              { name: 'React, Vite & Tailwind CSS', licence: 'MIT Licence', role: 'Frontend framework & styling' },
              { name: 'Lucide Icons', licence: 'ISC Licence', role: 'UI iconography' },
              { name: 'Blender (Export Pipeline)', licence: 'GNU GPL v3.0', role: 'Headless 3D asset processing' },
            ].map((lib) => (
              <div
                key={lib.name}
                className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-900/50 px-3.5 py-2.5"
              >
                <div>
                  <div className="text-xs font-medium text-slate-100">{lib.name}</div>
                  <div className="text-[11px] text-slate-400">{lib.role}</div>
                </div>
                <span className="shrink-0 rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                  {lib.licence}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
