# Tip analysis rubric

Analyze one AI prompt tip at a time. Return only valid JSON matching the requested schema. Do not include Markdown fences, prose, or extra keys.

## Goal

Tag the tip so we can compare how prompting advice changes over time. Focus on what problem the tip addresses and what technique it recommends.

## Problem tags

Use one or more of these exact values:

- `output_quality`: improves writing, usefulness, accuracy, specificity, creativity, or response quality.
- `bias_truthfulness`: reduces sycophancy, confirmation bias, framing bias, hallucination, or unsupported confidence.
- `context_acquisition`: helps the model gather, receive, preserve, or use better context.
- `workflow_reliability`: makes repeated work more reliable through process, loops, checks, or handoffs.
- `agent_delegation`: turns AI into a delegated worker, autonomous agent, subagent, or long-running assistant.
- `cost_management`: reduces model spend, token use, API cost, time cost, or wasted premium capacity.
- `risk_governance`: manages safety, privacy, security, human review, release risk, or trust boundaries.
- `domain_tool_use`: teaches use of a specific model, product, tool, modality, plugin, API, or platform.
- `learning_tutoring`: helps users learn, study, practice, or receive tutoring.
- `research_synthesis`: helps gather sources, compare evidence, synthesize research, or cite claims.
- `creative_production`: helps produce images, video, audio, design, fiction, campaigns, or other creative assets.
- `coding_software`: helps build, test, review, debug, or operate software.

## Technique tags

Use one or more of these exact values:

- `prompt_wording`: depends mainly on a phrase, wording tweak, prohibited phrase, or short instruction.
- `prompt_structure`: defines sections, ordered fields, formats, examples, constraints, or templates.
- `role_prompting`: assigns a persona, role, expert stance, critic, tutor, or perspective.
- `interaction_loop`: creates a back-and-forth process, retry loop, question loop, critique loop, or repair loop.
- `eval_test_harness`: uses test cases, evals, benchmarks, control cases, edge cases, or pass/fail checks.
- `tool_routing`: chooses or combines tools, integrations, plugins, browsers, calculators, files, apps, or APIs.
- `model_routing`: routes work across models or assigns planning, execution, review, or verification to different models.
- `governance_layer`: adds review, risk classification, receipts, auditability, sandboxing, flags, or human approval.
- `context_engineering`: improves context through documents, examples, constraints, background, memory, or clarifying questions.
- `multimodal_context`: uses screenshots, images, audio, video, camera, screen share, sketches, or visual references.
- `memory_knowledge_base`: uses persistent memory, project knowledge, reusable rules, docs, or skills.
- `human_review`: specifies what a person should inspect, approve, compare, rewrite, or decide.

## Artifact types

Choose exactly one:

- `one_shot_prompt`: a single prompt or phrase to paste.
- `prompt_template`: a reusable prompt with placeholders or sections.
- `conversation_pattern`: a way to conduct an interaction over turns.
- `workflow`: a multi-step process using prompts, tools, or people.
- `agent_goal`: a goal/spec for an agent that includes success criteria, boundaries, iteration, or stopping rules.
- `eval_harness`: an evaluation method, test suite, benchmark, or prompt-debugging harness.
- `governance_process`: a review, risk, audit, approval, receipt, or release process.
- `tool_tutorial`: instructions primarily about using a particular AI tool or feature.
- `conceptual_advice`: general mental model without a concrete prompt, process, or tool procedure.

## Scores

Use integers from 0 to 4.

`agency_level`:

- `0`: passive answer generation.
- `1`: guided response improvement.
- `2`: interactive assistant with clarifying questions or critique.
- `3`: delegated workflow with tools, loops, or multi-step execution.
- `4`: autonomous or semi-autonomous agent with goals, permissions, verification, or stopping conditions.

`verification_level`:

- `0`: no verification.
- `1`: subjective review or better wording only.
- `2`: model self-critique, alternate framing, or repeated chats.
- `3`: explicit tests, evals, edge cases, citations, receipts, or review checklist.
- `4`: empirical/tool-backed verification, end-to-end tests, sandboxing, shadow mode, or automated evaluator loop.

## Output schema

Return this exact JSON shape:

{
  "problem_tags": ["one or more problem tags, most relevant first"],
  "technique_tags": ["one or more technique tags, most relevant first"],
  "artifact_type": "one artifact type",
  "agency_level": 0,
  "verification_level": 0,
  "context_strategy": ["short snake_case labels for context sources or context moves"],
  "tool_model_specificity": ["short snake_case labels for named tools, models, platforms, or modalities"],
  "risk_governance": false,
  "domains": ["short snake_case labels for domains or use cases"],
  "summary": "one concise sentence describing the tip",
  "evidence": ["one to three short quotes or close paraphrases from the tip"]
}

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
