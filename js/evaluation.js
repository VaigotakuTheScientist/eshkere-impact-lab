// Ren beräkning: kan senare återanvändas utan sidans HTML.
function calculateScore(impact, feasibility, evidence) {
  const ratings = [impact, feasibility, evidence];
  const ratingsAreValid = ratings.every(
    (value) => Number.isInteger(value) && value >= 1 && value <= 5,
  );

  if (!ratingsAreValid) {
    throw new Error("Varje bedömning måste vara ett heltal mellan 1 och 5.");
  }

  const total = impact + feasibility + evidence;
  const maxTotal = 15;

  return Math.round((total / maxTotal) * 100);
}

const form = document.querySelector("#evaluation-form");
const result = document.querySelector("#result");
const idea = document.querySelector("#idea");

// Projektlänkar använder ?ide=... för att fylla i ett exempelnamn.
const examples = {
  osakerhet: "Exempel: När säger modellen jag vet inte?",
  information: "Exempel: Begriplig information före användning",
  modellkort: "Exempel: Ett öppet kort för modellens gränser",
};
const selectedIdea = new URLSearchParams(window.location.search).get("ide");

if (Object.hasOwn(examples, selectedIdea)) {
  idea.value = examples[selectedIdea];
}

document.querySelector("#calculate").disabled = false;

// Använd textContent så att användarens text aldrig tolkas som HTML.
function addResultText(tag, text, className = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  element.className = className;
  result.append(element);
}

// SVG visar samma poäng som texten. CSS sköter själva rörelsen.
function createScoreVisual(score) {
  const visual = document.createElement("div");
  visual.className = "score-visual";

  const svgNamespace = "http://www.w3.org/2000/svg";
  const ring = document.createElementNS(svgNamespace, "svg");
  ring.setAttribute("viewBox", "0 0 160 160");
  ring.setAttribute("aria-hidden", "true");

  for (const className of ["score-track", "score-fill"]) {
    const circle = document.createElementNS(svgNamespace, "circle");
    circle.setAttribute("cx", "80");
    circle.setAttribute("cy", "80");
    circle.setAttribute("r", "68");
    circle.setAttribute("pathLength", "100");
    circle.setAttribute("class", className);
    ring.append(circle);
  }

  // pathLength=100 gör att den ofyllda delen är 100 minus poängen.
  visual.style.setProperty("--score-gap", 100 - score);
  visual.append(ring);

  const scoreText = document.createElement("p");
  scoreText.className = "score";
  scoreText.textContent = `${score} / 100`;
  visual.append(scoreText);

  return visual;
}

form.addEventListener("submit", function (event) {
  event.preventDefault();

  const ideaName = idea.value.trim();

  if (!ideaName) {
    idea.setCustomValidity("Skriv ett namn som innehåller mer än mellanslag.");
    idea.reportValidity();
    return;
  }

  const impact = Number(form.elements.impact.value);
  const feasibility = Number(form.elements.feasibility.value);
  const evidence = Number(form.elements.evidence.value);
  const score = calculateScore(impact, feasibility, evidence);

  result.replaceChildren();
  addResultText("p", "ILLUSTRATIV POÄNG · INTE ETT FINANSIERINGSBESLUT", "eyebrow");
  addResultText("h2", ideaName);
  result.append(createScoreVisual(score));

  addResultText(
    "p",
    `Nytta: ${impact}/5 · Genomförbarhet: ${feasibility}/5 · Kunskapsläge: ${evidence}/5`,
  );

  // Börja med kunskapsläget och kontrollera sedan genomförbarhet och nytta.
  let nextStep;

  if (evidence <= 2) {
    nextStep =
      "samla underlag. Ett svagt kunskapsläge gör slutsatsen osäker, även om totalpoängen är hög.";
  } else if (feasibility <= 2) {
    nextStep =
      "minska omfattningen. Formulera ett experiment som går att genomföra med dina resurser.";
  } else if (impact <= 2) {
    nextStep = "precisera problemet och vem som skulle ha nytta av en lösning.";
  } else {
    nextStep =
      "skriv en testbar fråga och bestäm i förväg vad som skulle få dig att ändra uppfattning.";
  }

  addResultText("p", `Nästa steg: ${nextStep}`);

  const uncertainty = form.elements.uncertainty.value.trim();

  if (uncertainty) {
    addResultText("p", `Att undersöka: ${uncertainty}`);
  }

  // Visa resultatet även på små skärmar. Ingen animerad scroll behövs.
  result.scrollIntoView({ block: "nearest", behavior: "instant" });
});

// Dölj gamla slutsatser direkt när underlaget ändras.
form.addEventListener("input", function () {
  idea.setCustomValidity("");
  result.replaceChildren();
});
form.addEventListener("reset", function () {
  idea.setCustomValidity("");
  result.replaceChildren();
});
