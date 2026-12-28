/* The questions on the map.
   From Dr. Tamsin's "assumption game" in the Teeming call on Dec 20, 2026.
   She showed a statement on a slide and asked everyone to agree, disagree,
   or say "it depends". Not every slide was read out loud, so statements
   marked guess:true were reconstructed from what people said back.
   Fix the wording here and the map updates itself.

   Shape:
     short: the few words shown on the map itself (inani-style)
     branches: the colored arms coming off the center
     each question: id (never change it once replies exist), text,
     note (shown under the question), stance:true for agree/disagree/depends,
     bud:true starts as a closed seed that opens when tapped (or once it has replies),
     lab: id in Tamsin's Question Bank (Dec 21 packet), follow: her follow-up prompt */
window.QMAP = {
  center: {
    title: "The Assumption Game",
    sub: "Agree, disagree, or it depends?",
    intro: "Assumptions live in our lives and shape what we do together, whether we agree with them or not. Tap a question, pick where you stand, and say why. Every reply grows a new tendril on the map."
  },
  /* The Flip (Tamsin, Dec 21): our assumptions shape the conditions we create, and
     those conditions grow behaviors that seem to prove the assumption. Each lens is
     from her Living Design synthesis (Conceptual Source Brief). */
  lenses: {
    "perfectibility": { name: "Perfectibility", gist: "there is a correct endpoint, and we are progressing toward it",
      flip: "Possibility", flipGist: "unique capacities unfold in particular places", ask: "Who decides what better means?" },
    "human-flaw": { name: "Human Flaw", gist: "people need correction and control to be good",
      flip: "Human Potential", flipGist: "capacities emerge in developmental conditions", ask: "What conditions cultivate our different capacities?" },
    "separation": { name: "Separation", gist: "humans stand outside nature and can manage it as a resource",
      flip: "Belonging", flipGist: "we participate in nested living systems", ask: "What are we part of, and what sustains us?" }
  },
  flipExample: "If we believe people can\u2019t be trusted to take initiative, we create systems that control them. Eventually, they stop taking initiative, confirming our belief!",
  branches: [
    {
      id: "progress", title: "progress & invention", color: "#6f9b2f",
      blurb: "Is the world getting better, and what really drives new things into being?",
      questions: [
        { id: "better-place", short: "a better world?", stance: true, lab: "q001", lens: "perfectibility", text: "The world is becoming a better place.",
          note: "Better for whom, by what metric, and over what span of time? The last ten years, or the last ten thousand?" },
        { id: "necessity", short: "necessity invents?", stance: true, guess: true, text: "Necessity is the mother of invention.",
          note: "Or is it play, novelty, agency, or a response to constraint? Think of ants meeting a rock on their trail." },
        { id: "why-ai", short: "why not AI everywhere?", stance: false, text: "Why haven\u2019t all societies invented AI?",
          note: "Why have some societies invented all this stuff while others haven\u2019t, and is that even the right way to ask it?" },
        { id: "q002", short: "always room to improve?", stance: true, bud: true, lab: "q002", lens: "perfectibility", text: "There is always room for improvement.",
          note: "From Tamsin\u2019s Live Lab, Round One, ordinary truths.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q016", short: "right side of history?", stance: true, bud: true, lab: "q016", lens: "perfectibility", text: "We're on the right side of history.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q017", short: "evolving toward higher?", stance: true, bud: true, lab: "q017", lens: "perfectibility", text: "Society is evolving toward something higher.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q024", short: "destined for space?", stance: true, bud: true, lab: "q024", lens: "perfectibility", text: "Humanity is destined to become a spacefaring species.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q025", short: "end all suffering?", stance: true, bud: true, lab: "q025", lens: "perfectibility", text: "With the right economic system, we could eliminate human suffering.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" }
      ]
    },
    {
      id: "organizing", title: "how we organize", color: "#1f7a86",
      blurb: "Growth, incentives and rules: the assumptions under most organizations.",
      questions: [
        { id: "orgs-grow", short: "must success grow?", stance: true, lab: "q005", lens: "perfectibility", text: "A successful organization is a growing organization.",
          note: "What counts as \u201csuccessful,\u201d and what counts as growth? Bigger, or deeper and wider, like a denser web of relationships?" },
        { id: "incentives", short: "paid to be good?", stance: true, lab: "q010", lens: "human-flaw", text: "People need incentives to do their best work.",
          note: "Does money change why people do things? What about the joy of the work itself?" },
        { id: "rules", short: "rules or chaos?", stance: true, lab: "q011", lens: "human-flaw", text: "Without rules, people will take advantage of one another.",
          note: "Underneath it: are people inherently selfish? And who gets to make the rules?" },
        { id: "q003", short: "worth having, hard work?", stance: true, bud: true, lab: "q003", lens: "human-flaw", text: "Anything worth having requires hard work.",
          note: "From Tamsin\u2019s Live Lab, Round One, ordinary truths.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q006", short: "waste is inefficient?", stance: true, bud: true, lab: "q006", lens: "separation", text: "Waste is a sign of inefficiency.",
          note: "From Tamsin\u2019s Live Lab, Round One, ordinary truths.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q014", short: "competition, our best?", stance: true, bud: true, lab: "q014", lens: "human-flaw", text: "Competition brings out the best in people.",
          note: "From Tamsin\u2019s Live Lab, Round Two, human nature and morality.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q009", short: "selfish at heart?", stance: true, bud: true, lab: "q009", lens: "human-flaw", text: "People are fundamentally selfish.",
          note: "From Tamsin\u2019s Live Lab, Round Two, human nature and morality.", follow: "Under what conditions would that be true? What might change your response?" }
      ]
    },
    {
      id: "each-other", title: "right, wrong & each other", color: "#d08a1a",
      blurb: "Is anything universal among humans? What do we owe each other, and the places we pass through?",
      questions: [
        { id: "right-wrong", short: "just right or wrong?", stance: true, lab: "q012", lens: "perfectibility", text: "There are universal truths about right and wrong.",
          note: "Are there things that are universally good or bad among humans? Darwin could only find one thing all humans share: we blush when we think about getting caught." },
        { id: "less-fortunate", short: "help the less fortunate?", stance: true, lens: "perfectibility", guess: true, text: "We should help the less fortunate.",
          note: "Can anyone ordain a \u201cshould\u201d? Who decides who is less fortunate, and is the help actually helping?" },
        { id: "leave-no-trace", short: "leave no trace?", stance: true, lens: "separation", guess: true, text: "Leave no trace.",
          note: "Other species leave traces in parks and wild places. Why can\u2019t we? Why do people have to live outside the park?" },
        { id: "q008", short: "born good or bad?", stance: true, bud: true, lab: "q008", lens: "human-flaw", text: "Some people are inherently good and others inherently bad.",
          note: "From Tamsin\u2019s Live Lab, Round Two, human nature and morality.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "force-to-care", short: "argue someone into caring?", stance: true, by: "Inani", text: "No argument can force a psychopath to care.",
          note: "Is care a feeling, or something you do? Someone who calculates may still respond to leverage, or learn that friends pay better than enemies. But what happens when they don\u2019t need you anymore?" },
        { id: "q013", short: "punish wrongdoing?", stance: true, bud: true, lab: "q013", lens: "human-flaw", text: "Wrongdoing should be punished.",
          note: "From Tamsin\u2019s Live Lab, Round Two, human nature and morality.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q015", short: "ends justify means?", stance: true, bud: true, lab: "q015", lens: "perfectibility", text: "A good outcome can justify questionable means.",
          note: "From Tamsin\u2019s Live Lab, Round Two, human nature and morality.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q007", short: "independence is maturity?", stance: true, bud: true, lab: "q007", text: "Independence is a sign of maturity.",
          note: "From Tamsin\u2019s Live Lab, Round One, ordinary truths.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q004", short: "clean means civilized?", stance: true, bud: true, lab: "q004", lens: "perfectibility", text: "Cleanliness is a sign of civilization.",
          note: "From Tamsin\u2019s Live Lab, Round One, ordinary truths.", follow: "Under what conditions would that be true? What might change your response?" }
      ]
    },
    {
      id: "deeper", title: "beneath it all", color: "#8a5ab8",
      blurb: "Where the game was heading when time ran out.",
      questions: [
        { id: "mohawk", short: "three old assumptions", stance: false, text: "Which of these three assumptions shapes your life most?",
          note: "Tamsin\u2019s Living Design lens, inspired by Seneca scholar John Mohawk\u2019s Utopian Legacies: (1) perfectibility, that there is one correct endpoint and we are progressing toward it; (2) the human flaw, that people need correction and control to be good; and (3) separation, that humans stand outside nature and can manage it as a resource." },
        { id: "sacred", short: "what\u2019s sacred?", stance: false, text: "What\u2019s sacred, and why?",
          note: "Why do we hold certain things as sacred, including mutual respect and each other\u2019s autonomy? Hamadryas baboons will turn their backs on a peanut rather than fight over it. A precursor to the sacred?" },
        { id: "parasitic", short: "rewrite the paradigm?", stance: false, text: "How do we rewrite the parasitic paradigm from within?",
          note: "A closing question from the group, carried into the next call." }
      ]
    },
    {
      id: "nature-limits", title: "nature, limits & the future", color: "#4f8a5b",
      blurb: "Round Three of Tamsin\u2019s Live Lab: what we assume about nature, limits, life and death.",
      questions: [
        { id: "q019", short: "nature, a resource?", stance: true, bud: true, lab: "q019", lens: "separation", text: "Nature is a resource.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q018", short: "tech solves climate?", stance: true, bud: true, lab: "q018", lens: "perfectibility", text: "Technology will solve climate change.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q020", short: "energy beats limits?", stance: true, bud: true, lab: "q020", lens: "separation", text: "With enough energy, we can overcome any limit.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q021", short: "death, opposite of life?", stance: true, bud: true, lab: "q021", lens: "separation", text: "Death is the opposite of life.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q022", short: "disease, a failure?", stance: true, bud: true, lab: "q022", lens: "separation", text: "Disease is a failure of the body.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" },
        { id: "q023", short: "weeds undesirable?", stance: true, bud: true, lab: "q023", lens: "separation", text: "Weeds are undesirable plants.",
          note: "From Tamsin\u2019s Live Lab, Round Three, progress, nature and the future.", follow: "Under what conditions would that be true? What might change your response?" }
      ]
    },
    {
      id: "class-purpose", title: "purpose & learning", color: "#b8577f", by: "Mouse",
      blurb: "More assumptions to play with, added by Mouse after the call.",
      questions: [
        { id: "worth-doing", short: "worth doing, has a purpose?", stance: true, by: "Mouse", text: "Everything worth doing has a purpose." },
        { id: "understanding", short: "understanding brings us closer?", stance: true, by: "Mouse", text: "Understanding something improves our relationship with it." },
        { id: "intentional", short: "learning on purpose?", stance: true, by: "Mouse", text: "Learning should be intentional." },
        { id: "better-people", short: "on us to become better?", stance: true, by: "Mouse", text: "We are responsible for becoming better people." }
      ]
    },
    {
      id: "class-systems", title: "systems & nature", color: "#3f78b8", by: "Mouse",
      blurb: "More assumptions to play with, added by Mouse after the call.",
      questions: [
        { id: "shared-vision", short: "cooperation needs a shared vision?", stance: true, by: "Mouse", text: "Cooperation requires a shared vision." },
        { id: "harmonious", short: "healthy means harmonious?", stance: true, by: "Mouse", text: "A healthy system is a harmonious system." },
        { id: "nature-teaches", short: "nature teaches?", stance: true, by: "Mouse", text: "Nature has something to teach us." },
        { id: "every-problem", short: "every problem, a solution?", stance: true, by: "Mouse", text: "Every problem deserves a solution." }
      ]
    }
  ]
};
