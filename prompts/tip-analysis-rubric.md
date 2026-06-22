# Tip analysis rubric

Analyze one AI prompt tip at a time. Return only valid JSON matching the requested schema. Do not include Markdown fences, prose, or extra keys.

## Goal

Tag the tip so we can compare how prompting advice changes over time. Focus on what problem the tip addresses and what technique it recommends.

## Problem tags

{{tags:problem_tags}}

## Technique tags

{{tags:technique_tags}}

## Artifact types

{{tags:artifact_type}}

## Scores

Use integers from 1 to 5 for each dimension below. Level 3 is always a deliberate "bridge" or midpoint state.

{{scales:agency_level}}

{{scales:verification_level}}

{{scales:user_technical_proficiency}}

{{scales:execution_temporality}}

{{scales:data_permeability}}

{{scales:infrastructure_durability}}

## Output schema

Return this exact JSON shape:

{
  "problem_tags": ["one or more problem tags, most relevant first"],
  "technique_tags": ["one or more technique tags, most relevant first"],
  "artifact_type": "one artifact type",
  "agency_level": 1,
  "verification_level": 1,
  "user_technical_proficiency": 1,
  "execution_temporality": 1,
  "data_permeability": 1,
  "infrastructure_durability": 1,
  "context_strategy": ["short snake_case labels for context sources or context moves"],
  "tool_model_specificity": ["short snake_case labels for named tools, models, platforms, or modalities"],
  "risk_governance": false,
  "domains": ["short snake_case labels for domains or use cases"],
  "custom_tags": ["only use if the predefined tags miss a critical new concept"],
  "custom_tag_rationale": "brief explanation of why the existing tags were insufficient",
  "summary": "one concise sentence describing the tip",
  "evidence": ["one to three short quotes or close paraphrases from the tip"]
}

## Emerging trends & custom tags

AI is evolving rapidly. If a tip relies on a completely novel problem, technique, or paradigm that is not adequately captured by the predefined lists above, you may invent up to two new tags.

- Place these in the `custom_tags` array.
- They must be formatted in `snake_case`.
- You must use the `custom_tag_rationale` field to explain exactly why the predefined tags failed to capture the concept.
- Do not use this just for synonyms. Only use this for genuinely new technological shifts.
- Leave `custom_tags` as an empty array and `custom_tag_rationale` as an empty string when the predefined tags are sufficient.

## Decision rules

- List the most relevant tag first in each tags array; that first tag is the primary.
- Prefer tags based on the actual recommended action, not the newsletter headline.
- Use `domain_tool_use` when the value depends on a named tool, model, platform, or modality.
- Use `agent_delegation` only when the AI is being assigned work, not merely asked a question.
- Use `workflow_reliability` when the tip adds repeatability, loops, tests, handoffs, or operational discipline.
- Use `risk_governance` when the tip explicitly mentions trust, risk, human review, security, privacy, approval, receipts, or what can go wrong.
- Use `context_engineering` when the main technique is adding, gathering, preserving, or structuring context.
- Keep `summary` neutral and do not claim the tip works unless the tip itself provides evidence.
- Keep `evidence` brief enough to fit in frontmatter.
