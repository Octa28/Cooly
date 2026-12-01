import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CaretLeft } from "@phosphor-icons/react/dist/ssr";
import { card } from "@/components/ui/styles";
import { DownloadPdfButton } from "@/components/recipes/DownloadPdfButton";
import { RecipeIngredients } from "@/components/recipes/RecipeIngredients";
import { getRecipe, RECIPES } from "@/lib/data";
import { getPhoto } from "@/lib/photos";

/** The live prototype, printed in the PDF footer. */
const SITE_URL = "https://octa28.github.io/Cooly";

export function generateStaticParams() {
  return RECIPES.map((r) => ({ id: r.id }));
}

export async function generateMetadata(props: PageProps<"/recipes/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  return { title: `${getRecipe(id)?.title ?? "Recipe"} · Cooly` };
}

export default function RecipePage(props: PageProps<"/recipes/[id]">) {
  return (
    <main id="main" className="px-5 pt-3 pb-8">
      <Link href="/recipes" className="-ml-2 inline-flex min-h-11 print:hidden items-center gap-1 rounded-control px-2 font-medium text-accent">
        <CaretLeft size={20} weight="bold" aria-hidden="true" />
        Recipes
      </Link>
      {/* The back link shows at once; the recipe streams in behind this boundary (Next.js instant navigation). */}
      <Suspense fallback={<div aria-busy="true" className="min-h-screen" />}>
        <Recipe params={props.params} />
      </Suspense>
    </main>
  );
}

async function Recipe({ params }: { params: PageProps<"/recipes/[id]">["params"] }) {
  const { id } = await params;
  const recipe = getRecipe(id);
  if (!recipe) notFound();
  const photo = getPhoto(recipe.id);

  return (
    <>
      {/* Print only: the wordmark at the top of the PDF. */}
      <p aria-hidden="true" className="hidden font-display text-title-2 font-extrabold print:block">
        Cooly
      </p>
      {photo && (
        // The dish, large (D-34), with who took it underneath. Smaller on paper so the PDF stays short.
        <figure className="mt-2 print:mt-3">
          {/* eslint-disable-next-line @next/next/no-img-element -- static export, no image server */}
          <img
            src={photo.src}
            alt={photo.alt}
            width={1200}
            height={900}
            decoding="async"
            className="aspect-[4/3] w-full rounded-card bg-line object-cover print:h-[4.5cm] print:w-auto"
          />
          {/* Licence terms (CC BY / BY-SA): who, which licence, where from, and that it was cropped. */}
          <figcaption className="mt-1.5 text-label text-ink-muted">
            Photo:{" "}
            {photo.sourceUrl ? (
              <a href={photo.sourceUrl} className="underline underline-offset-2" target="_blank" rel="noreferrer">
                {photo.credit}
              </a>
            ) : (
              photo.credit
            )}{" "}
            · {photo.license}
            {photo.sourceUrl && ", cropped"} · a similar dish, not this exact recipe
          </figcaption>
        </figure>
      )}
      <h1 className="mt-2 font-display text-title font-extrabold">{recipe.title}</h1>
      <p className="mt-2 text-secondary text-ink-muted">
        <span className="tabular-nums">{recipe.minutes} min</span> · <span className="tabular-nums">{recipe.servings}</span> servings ·{" "}
        {recipe.cuisine}
      </p>
      <p className="mt-3">{recipe.summary}</p>

      <DownloadPdfButton title={recipe.title} />

      <RecipeIngredients recipe={recipe} />

      <section aria-labelledby="steps-title" className="mt-10 print:mt-6">
        <h2 id="steps-title" className="text-body font-semibold">
          Steps
        </h2>
        <ol className="mt-3 flex flex-col gap-3 print:mt-1 print:gap-0">
          {recipe.steps.map((step, i) => (
            <li key={i} className={`flex gap-3 p-4 ${card} break-inside-avoid print:py-1.5`}>
              <span
                aria-hidden="true"
                className="grid size-7 shrink-0 place-items-center rounded-full bg-raised text-label font-semibold tabular-nums"
              >
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <p className="mt-10 text-label text-ink-muted">
        Cooly is a helper, not a safety tool. Always check food labels; recipe matches are not a medical guarantee for
        allergies.
      </p>
      {/* Print only: where the recipe came from. */}
      <p className="mt-6 hidden border-t border-line pt-3 text-label print:block">
        From Cooly · {SITE_URL}/recipes/{recipe.id}/
      </p>
    </>
  );
}
