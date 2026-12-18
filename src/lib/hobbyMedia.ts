/**
 * Maps each service listing's category and title keywords to a moody,
 * dark-lit hobby/craft background image in /public/hobbies/.
 */
export function getHobbyBackdrop(category: string, title = ""): string {
  const haystack = `${title} ${category}`.toLowerCase();

  if (haystack.includes("guitar") || haystack.includes("ukulele")) {
    return "/hobbies/guitar.jpg";
  }
  if (
    haystack.includes("piano") ||
    haystack.includes("keyboard") ||
    haystack.includes("music") ||
    haystack.includes("sight-reading")
  ) {
    return "/hobbies/piano.jpg";
  }
  if (
    haystack.includes("bike") ||
    haystack.includes("cycle") ||
    haystack.includes("repair") ||
    haystack.includes("home & repair")
  ) {
    return "/hobbies/bike-repair.jpg";
  }
  if (
    haystack.includes("bake") ||
    haystack.includes("sourdough") ||
    haystack.includes("focaccia") ||
    haystack.includes("cooking") ||
    haystack.includes("kitchen") ||
    haystack.includes("pastry")
  ) {
    return "/hobbies/baking.jpg";
  }
  if (
    haystack.includes("laptop") ||
    haystack.includes("react") ||
    haystack.includes("typescript") ||
    haystack.includes("tech") ||
    haystack.includes("code") ||
    haystack.includes("ssd")
  ) {
    return "/hobbies/tech-laptop.jpg";
  }
  if (
    haystack.includes("tailor") ||
    haystack.includes("garment") ||
    haystack.includes("alteration") ||
    haystack.includes("stitch") ||
    haystack.includes("sewing")
  ) {
    return "/hobbies/tailoring.jpg";
  }
  if (
    haystack.includes("photo") ||
    haystack.includes("camera") ||
    (haystack.includes("portrait") && !haystack.includes("watercolor")) ||
    haystack.includes("headshot") ||
    haystack.includes("video") ||
    haystack.includes("film")
  ) {
    return "/hobbies/photography.jpg";
  }
  if (
    haystack.includes("tutor") ||
    haystack.includes("math") ||
    haystack.includes("physics") ||
    haystack.includes("calculus") ||
    haystack.includes("cbse") ||
    haystack.includes("study")
  ) {
    return "/hobbies/tutoring.jpg";
  }
  if (
    haystack.includes("yoga") ||
    haystack.includes("fitness") ||
    haystack.includes("wellness") ||
    haystack.includes("running") ||
    haystack.includes("mobility") ||
    haystack.includes("conditioning")
  ) {
    return "/hobbies/wellness.jpg";
  }

  return "/hobbies/crafts-other.jpg";
}
