# ⚙️ Note Building Rules

These are the rules Claude follows every time it processes the [[Inbox]] and builds notes. You can edit them — Claude will follow your changes.

## 1. Processing the Inbox
- Read everything under **Topics**, **Questions** and **From the ward** in [[Inbox]]. Raw, messy, half-sentences, abbreviations and typos are all fine.
- For each item decide:
  - **New topic** → write a full note in the right specialty folder using [[Templates/Disease Template]].
  - **Question on an existing topic** → answer it in that note's **My Questions** section, and add it to [[Questions/Q&A Log]].
  - **Question with no note yet** → write the topic note first, then answer the question inside it.
  - **Unclear item** → leave it in the Inbox under **Needs clarification** with a short question back to the user.
- Move every processed item to **Processed** at the bottom of the Inbox, with the date and a link to where it was answered. **Never silently delete the user's original words.**
- Update the specialty index, [[Study Tracker]] and [[Questions/Q&A Log]].

## 2. Layered learning (weak foundation → expert)
Every topic note is built in 4 levels. A reader must be able to stop at any level and still have a complete, correct picture.
1. **Level 1 – Foundation:** the basic science underneath (anatomy, physiology, biochemistry, pharmacology). Plain language, no assumed knowledge. Explain *why*.
2. **Level 2 – Clinical core:** what a competent resident must know: presentation, diagnosis, first-line management.
3. **Level 3 – Advanced:** guideline detail, special populations (pregnancy, elderly, CKD), complications, pitfalls, exam favourites.
4. **Level 4 – Expert:** landmark trials, controversies, mechanisms in depth, edge cases, what experts do differently.

Prerequisites: if a topic depends on basics the user may lack, link to (or create) a short **foundation note** for it (e.g. [[Cardiac Physiology]] before [[Heart Failure]]).

## 3. Scenario-based learning
Every note ends with **3 clinical scenarios** of increasing difficulty (basic → intermediate → expert), set in realistic ward/ED situations, including Pakistani practice context where relevant. Each scenario reveals step by step, with the answer hidden in a collapsible box:
```
> [!question]- Q1. What is your next step?
> Answer + reasoning
```

## 4. Authentic information
- Base management on the **latest major guidelines** (e.g. ESC, AHA/ACC, NICE, KDIGO, GOLD, GINA, ADA, IDSA, Surviving Sepsis, WHO), and **name the guideline and year** next to the recommendation.
- Cite landmark trials by name and year.
- Each note has a **Sources & Guideline versions** section and a **Last reviewed** date.
- When evidence is uncertain, guidelines disagree, or something may have changed recently, **say so clearly** — never invent figures, doses or trial names.
- Doses are given as typical adult doses with a reminder to check local formulary.

## 5. Style
- Short sentences, tables for comparisons, mnemonics only if genuinely helpful.
- Link generously with `[[ ]]` to related topics.
- Flashcards in `Question::Answer` format, 10–20 per note.

## 6. Drug topics — always cover
For any medication or drug class: **what to give · when to give · how to select · dose · what to monitor · side effects · how to escalate / de-escalate · when, how and what to switch to · interactions · special populations.**

## 7. Learning order
Sort Inbox topics into the [[Learning Plan]], foundations first, and write them in batches.
