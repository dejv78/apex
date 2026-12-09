# 0022: Editable favorite pigments

Status: Accepted (2026-12-09). Supersedes the `hideByDefault` consequence of ADR 0017 (hidden
pigments, already softened by ADR 0020's dialog).

## Context

The plots showed only the pigments without `hideByDefault` in the data, unless "Show all available
pigments" was on. What counts as a pigment worth showing is personal, and fixed data cannot capture
that.

## Decision

- `hideByDefault` is replaced by the required boolean `defaultFavorite` on each pigment (true for
  the pigments that were not hidden). It is only the starting point.
- The plots show the **favorites**: the user's own list if there is one, else the pigments with
  `defaultFavorite`. "Show all available pigments" (and its `hidden` URL parameter) is unchanged.
- A star icon button next to that toggle opens the **favorites editor** (lazy chunk, like the "Add
  pigment" dialog): every pigment with a star, search, family filter and order as in the picker.
  A click applies at once. A round backwards arrow in the dialog header resets to the default
  favorites; it is disabled while nothing was changed. An empty list is allowed.
- The user's list is kept in `localStorage` under `apex.favorites` as a JSON array of pigment ids
  (`FavoritesStore`). It exists only after the first edit and takes precedence over the defaults;
  reset deletes it. Unknown ids and bad data are ignored. Storage that is missing or refuses writes
  means favorites last for the session only.
- Favorites are **not** in the shareable URL (ADR 0021): they are a personal setting. A shared mix
  with a non-favorite pigment still opens, because the selection never depended on visibility.

## Consequences

- Editing favorites changes the visible pigments, so the mixture gamut and cloud are recomputed.
- Adding a pigment to the data needs a `defaultFavorite` value; the dataset validation checks it.
  Pigments added later do not appear as favorites for a user who has a stored list until starred.
