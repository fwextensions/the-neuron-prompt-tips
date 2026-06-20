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

Use integers from 1 to 5 for each dimension below. Level 3 is always a deliberate "bridge" or midpoint state.

`agency_level` (Autonomy Scale — how much independent decision-making power the AI is given):

- `1` (Vending Machine): Passive generation. Single-turn prompt in, answer out.
- `2` (Collaborator): Interactive assistance. AI asks clarifying questions or suggests options, but human drives.
- `3` (Delegated Planner): Plan-and-pause. AI breaks a goal into steps, stops, and waits for human approval before executing.
- `4` (Task Agent): Boundaried autonomy. AI loops, thinks, and executes multiple steps with tools until a definition-of-done is met.
- `5` (Autonomous System): Unsupervised operation. AI responds to scheduled triggers or system events without human initiation.

`verification_level` (Trust Scale — how heavily the AI's output is scrutinized before acceptance):

- `1` (Blind Trust): Zero verification. Output accepted at face value.
- `2` (Vibe Check): Subjective self-critique. "Are you sure?" or asking the model to find its own loopholes.
- `3` (Structured Evidence): The receipt stage. Citations, AI work receipts, strict rubrics, or explicit unknown-flagging.
- `4` (Empirical / Cross-Validation): External testing. Independent judge model, compiler/linter checks, or eval suite.
- `5` (Production Governance): Infrastructure-level verification. Shadow mode, permission maps, or isolated VMs.

`user_technical_proficiency` (Friction Scale — how much technical setup the tip expects from the user):

- `1` (Casual): Plain text chatting. No special formatting.
- `2` (Novice): Prompt structuring with markdown, XML tags, or formatting rules.
- `3` (Power User): Native UI features for persistence — Custom GPTs, Claude Projects, NotebookLM. No code, but platform fluency required.
- `4` (Vibe Coder): Visual automation or AI coding tools — n8n/Zapier, Cursor, or running terminal commands someone else wrote.
- `5` (Developer): Custom eval suites, .md/.json manifest files, DSPy, or hosting local models via CLI.

`execution_temporality` (Time Scale — how long the AI works and how it paces itself):

- `1` (Instant): Single-turn. Answer in seconds.
- `2` (Iterative): Multi-turn chat refinement in one sitting.
- `3` (Checkpointing): Plan-and-pause loop. AI does work, builds a blueprint, stops for approval, then executes.
- `4` (Asynchronous): Background tasks. AI spends 10–30 minutes on deep research, code tests, or data processing.
- `5` (Continuous): Scheduled or 24/7 execution. Cron jobs, Slack monitoring, or self-improvement overnight.

`data_permeability` (Access Scale — how deeply the AI is embedded into the user's digital life):

- `1` (Zero Context): Blank slate. AI relies entirely on pre-trained weights.
- `2` (Manual Injection): User copy/pastes documents, transcripts, or emails into the chat.
- `3` (Read-Only Integration): AI has active retrieval — web search, connected Google Drive, or codebase file fetching.
- `4` (Sandboxed Write Access): AI takes actions in safe environments — drafting emails without sending, code to staging branches.
- `5` (Production Write Access): Full agency — pushing code, sending emails, purchasing, or running live terminal commands.

`infrastructure_durability` (Lifespan Scale — how long the prompt/system is intended to survive):

- `1` (Disposable): Burner chat. Answer received, thread abandoned.
- `2` (Reusable Asset): Saved prompt template, text-expander snippet, or copy-paste formula kept in notes.
- `3` (Stateful Workspace): Living container — Claude Project or Gemini Notebook that accretes context over months.
- `4` (Governing Protocol): Formalized rule document — CLAUDE.md, AGENTS.md, or strict system prompt governing a project.
- `5` (Self-Optimizing System): Automated evaluation pipelines like DSPy that rewrite and optimize their own prompts.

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
