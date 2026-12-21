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
     note (shown under the question), stance:true for agree/disagree/depends */
window.QMAP = {
  center: {
    title: "The Assumption Game",
    sub: "Agree, disagree, or it depends?",
    intro: "Assumptions live in our lives and shape what we do together, whether we agree with them or not. Tap a question, pick where you stand, and say why. Every reply grows a new tendril on the map."
  },
  branches: [
    {
      id: "progress", title: "progress & invention", color: "#6f9b2f",
      blurb: "Is the world getting better, and what really drives new things into being?",
      questions: [
        { id: "better-place", short: "a better world?", stance: true, text: "The world is becoming a better place.",
          note: "Better for whom, by what metric, and over what span of time? The last ten years, or the last ten thousand?" },
        { id: "necessity", short: "necessity invents?", stance: true, guess: true, text: "Necessity is the mother of invention.",
          note: "Or is it play, novelty, agency, or a response to constraint? Think of ants meeting a rock on their trail." },
        { id: "why-ai", short: "why not AI everywhere?", stance: false, text: "Why haven\u2019t all societies invented AI?",
          note: "Why have some societies invented all this stuff while others haven\u2019t, and is that even the right way to ask it?" }
      ]
    },
    {
      id: "organizing", title: "how we organize", color: "#1f7a86",
      blurb: "Growth, incentives and rules: the assumptions under most organizations.",
      questions: [
        { id: "orgs-grow", short: "must success grow?", stance: true, guess: true, text: "Successful organizations grow.",
          note: "What counts as \u201csuccessful,\u201d and what counts as growth? Bigger, or deeper and wider, like a denser web of relationships?" },
        { id: "incentives", short: "paid to be good?", stance: true, text: "People need incentives to do good work.",
          note: "Does money change why people do things? What about the joy of the work itself?" },
        { id: "rules", short: "rules or chaos?", stance: true, text: "Without rules, people take advantage of others.",
          note: "Underneath it: are people inherently selfish? And who gets to make the rules?" }
      ]
    },
    {
      id: "each-other", title: "right, wrong & each other", color: "#d08a1a",
      blurb: "Is anything universal among humans? What do we owe each other, and the places we pass through?",
      questions: [
        { id: "right-wrong", short: "just right or wrong?", stance: true, text: "Some things are just right or wrong.",
          note: "Are there things that are universally good or bad among humans? Darwin could only find one thing all humans share: we blush when we think about getting caught." },
        { id: "less-fortunate", short: "help the less fortunate?", stance: true, guess: true, text: "We should help the less fortunate.",
          note: "Can anyone ordain a \u201cshould\u201d? Who decides who is less fortunate, and is the help actually helping?" },
        { id: "leave-no-trace", short: "leave no trace?", stance: true, guess: true, text: "Leave no trace.",
          note: "Other species leave traces in parks and wild places. Why can\u2019t we? Why do people have to live outside the park?" }
      ]
    },
    {
      id: "deeper", title: "beneath it all", color: "#8a5ab8",
      blurb: "Where the game was heading when time ran out.",
      questions: [
        { id: "mohawk", short: "three old assumptions", stance: false, text: "Which of these three assumptions shapes your life most?",
          note: "Seneca scholar John Mohawk described three assumptions of European life that changed everything in the Americas: (1) perfectibility, that there is one right way and we are progressing toward it; (2) the human flaw, that people are inherently bad and need outside authority to be good; and (3) that humans are fundamentally separate from animals." },
        { id: "sacred", short: "what\u2019s sacred?", stance: false, text: "What\u2019s sacred, and why?",
          note: "Why do we hold certain things as sacred, including mutual respect and each other\u2019s autonomy? Hamadryas baboons will turn their backs on a peanut rather than fight over it. A precursor to the sacred?" },
        { id: "parasitic", short: "rewrite the paradigm?", stance: false, text: "How do we rewrite the parasitic paradigm from within?",
          note: "A closing question from the group, carried into the next call." }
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
