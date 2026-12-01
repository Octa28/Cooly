import Link from "next/link";
import { StatusPill } from "@/components/ui/StatusPill";
import { card, primaryButton } from "@/components/ui/styles";
import { getIngredient, storeName } from "@/lib/data";
import { formatAmount, formatEUR } from "@/lib/format";
import { getPhoto } from "@/lib/photos";
import type { Completion } from "@/lib/recommender/pricing";
import type { Recipe, RecipeMatch } from "@/lib/types";

const DIET_LABEL = { vegan: "Vegan", vegetarian: "Vegetarian" } as const;

/** What's still needed, in plain words: "garlic, eggs (2 more)". */
function missingText(match: RecipeMatch): string {
  return match.items
    .filter((i) => i.state !== "covered")
    .map((i) => {
      const ingredient = getIngredient(i.id);
      const name = ingredient.name.toLowerCase();
      return i.state === "partial" ? `${name} (${formatAmount(i.missingAmount, ingredient)} more)` : name;
    })
    .join(", ");
}

/** "€1.85 to finish at Jumbo". */
function Cost({ completion, everything }: { completion: Completion; everything: boolean }) {
  const shops = new Set(completion.items.map((i) => i.storeId)).size;
  const where = completion.storeId ? `at ${storeName(completion.storeId)}` : `across ${shops} shops`;
  const unpriced = completion.unpriced.map((id) => getIngredient(id).name.toLowerCase()).join(", ");
  return (
    <p className="text-secondary text-ink-muted">
      <span className="text-body font-semibold text-ink tabular-nums">{formatEUR(completion.cents)}</span>{" "}
      {everything ? "to buy everything" : "to finish"} {where}
      {unpriced && ` · No price yet for ${unpriced}`}
    </p>
  );
}

interface Props {
  recipe: Recipe;
  /** Null on the "Popular recipes" list, before anything is in the fridge. */
  match: RecipeMatch | null;
  completion: Completion;
}

/**
 * Recipe card: a photo across the top when the recipe has one (D-34), then the status pill, what's missing,
 * the cost to finish and one solid action. Without a photo it is the text-only card.
 */
export function RecipeCard({ recipe, match, completion }: Props) {
  const diet = recipe.dietTags.includes("vegan") ? DIET_LABEL.vegan : recipe.dietTags.includes("vegetarian") ? DIET_LABEL.vegetarian : null;
  const titleId = `recipe-${recipe.id}`;
  const needsShopping = !match || match.missingCount > 0;
  const photo = getPhoto(recipe.id);

  return (
    <article aria-labelledby={titleId} className={`${card} overflow-hidden`}>
      {photo && (
        // Decorative here (alt=""): the title right below says what it is. A plain <img>, because the static
        // export has no image server; width/height reserve the space so the list doesn't jump while it loads.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={photo.src}
          alt=""
          width={1200}
          height={675}
          loading="lazy"
          decoding="async"
          className="aspect-[16/9] w-full bg-line object-cover"
        />
      )}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 id={titleId} className="font-display text-[1.3125rem] leading-tight font-semibold">
            {recipe.title}
          </h3>
          {match && <StatusPill status={match.status} missing={match.missingCount} />}
        </div>
        <p className="mt-1 text-secondary text-ink-muted">
          {match ? `You have ${match.haveCount} of ${match.items.length}` : recipe.summary}
          {" · "}
          <span className="whitespace-nowrap tabular-nums">{recipe.minutes} min</span>
          {diet && ` · ${diet}`}
        </p>

        {match && match.missingCount > 0 && (
          <p className="mt-3 text-secondary">
            <span className="font-semibold">Need </span>
            {missingText(match)}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          {needsShopping ? <Cost completion={completion} everything={!match} /> : <p className="text-secondary text-ink-muted">Nothing to buy</p>}
          <Link href={`/recipes/${recipe.id}`} aria-describedby={titleId} className={`w-full ${primaryButton}`}>
            Start prepping
          </Link>
        </div>
      </div>
    </article>
  );
}
