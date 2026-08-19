-- Model answers for HR / behavioral / interview questions.
--
-- The `questions.expected` column holds a short rubric of what a good answer
-- covers (used by the voice coach). `model_answer` is the full, adaptable
-- model answer written for the candidate, surfaced through the "View answer"
-- option in the question list and on the drawn-question panel.
--
-- Content scope: every HR and Behavioral question, plus the interview
-- questions that have a scriptable "best answer" (debugging method,
-- complexity walk-through, consistent hashing). System-design questions keep
-- a NULL model_answer — they are best answered with a live design framework,
-- not a memorised script.

ALTER TABLE public.questions ADD COLUMN IF NOT EXISTS model_answer text;
COMMENT ON COLUMN public.questions.model_answer IS
  'Curated model answer for HR / behavioral / interview questions, shown via the View answer option.';

-- Expose model_answer through the full-question serialiser (draw_question and
-- get_question both build on this).
CREATE OR REPLACE FUNCTION public.question_to_jsonb(q public.questions)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'id', q.id,
    'title', q.title,
    'description', q.description,
    'type', q.type,
    'difficulty', q.difficulty,
    'prompt', q.prompt,
    'examples', q.examples,
    'constraints', q.constraints,
    'starter', q.starter,
    'expected', q.expected,
    'tags', q.tags,
    'companies', q.companies,
    'model_answer', q.model_answer,
    'is_active', q.is_active,
    'created_at', q.created_at,
    'updated_at', q.updated_at,
    'topics', COALESCE(
      (SELECT jsonb_agg(t.name ORDER BY t.name)
       FROM public.question_topics qt
       JOIN public.topics t ON t.id = qt.topic_id
       WHERE qt.question_id = q.id),
      '[]'::jsonb
    ),
    'sheets', COALESCE(
      (SELECT jsonb_agg(s.name ORDER BY s.name)
       FROM public.question_sheet_members m
       JOIN public.question_sheets s ON s.id = m.sheet_id
       WHERE m.question_id = q.id),
      '[]'::jsonb
    )
  );
$$;

-- Sheet question rows now also carry the category and the model answer, so the
-- explore list can show the "View answer" option without an extra fetch.
DROP FUNCTION IF EXISTS public.list_sheet_questions(text, text, text[], text[], boolean, uuid, integer, integer);

CREATE FUNCTION public.list_sheet_questions(
  _slug text,
  _search text DEFAULT NULL,
  _difficulties text[] DEFAULT ARRAY[]::text[],
  _topics text[] DEFAULT ARRAY[]::text[],
  _solved boolean DEFAULT NULL,
  _user_id uuid DEFAULT NULL,
  _limit integer DEFAULT 25,
  _offset integer DEFAULT 0
)
RETURNS TABLE (
  pos bigint,
  id text,
  title text,
  type text,
  difficulty text,
  topics text[],
  companies text[],
  source_url text,
  model_answer text,
  solved boolean,
  total bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH base AS (
    SELECT
      m.question_id AS id,
      q.title,
      q.type,
      q.difficulty,
      q.source_url,
      q.model_answer,
      m.position,
      COALESCE(array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL), ARRAY[]::text[]) AS topics,
      COALESCE(q.companies, ARRAY[]::text[]) AS companies,
      EXISTS (
        SELECT 1 FROM public.solved_questions sq
        WHERE sq.question_id = m.question_id AND sq.user_id = _user_id
      ) AS solved
    FROM public.question_sheet_members m
    JOIN public.questions q ON q.id = m.question_id AND q.is_active
    JOIN public.question_sheets s ON s.id = m.sheet_id
    LEFT JOIN public.question_topics qt ON qt.question_id = m.question_id
    LEFT JOIN public.topics t ON t.id = qt.topic_id
    WHERE s.slug = _slug
    GROUP BY m.question_id, q.title, q.type, q.difficulty, q.source_url, q.model_answer, q.companies, m.position
  ),
  filtered AS (
    SELECT *
    FROM base
    WHERE
      (_search IS NULL OR _search = '' OR base.title ILIKE '%' || _search || '%')
      AND (cardinality(_difficulties) = 0 OR base.difficulty = ANY(_difficulties))
      AND (cardinality(_topics) = 0 OR base.topics && _topics)
      AND (_solved IS NULL OR base.solved = _solved)
  )
  SELECT
    f.position AS pos,
    f.id,
    f.title,
    f.type,
    f.difficulty,
    f.topics,
    f.companies,
    f.source_url,
    f.model_answer,
    f.solved,
    count(*) OVER () AS total
  FROM filtered f
  ORDER BY f.position NULLS LAST, f.title
  LIMIT _limit OFFSET _offset;
$$;

REVOKE ALL ON FUNCTION public.list_sheet_questions(text, text, text[], text[], boolean, uuid, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_sheet_questions(text, text, text[], text[], boolean, uuid, integer, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_sheet_questions(text, text, text[], text[], boolean, uuid, integer, integer) TO service_role;

-- --- Model answers -----------------------------------------------------------

UPDATE public.questions SET model_answer = $q$Structure it in three beats: present, proof, and pull. Current role and scope first (one or two sentences), then one signature project with a measurable outcome, then a specific, researched reason this role is the next step. Keep it to about 90 seconds — no life story.

Example answer: "I'm a software engineer with five years of experience, currently at [Company], where I own the checkout and payments flow — a system serving roughly two million orders a month. The project I'm proudest of is replacing our legacy payment orchestration, which cut our failed-checkout rate from 3.4% to 1.1% and paid for itself in about four months; it was a good mix of hard distributed-systems problems and clear user impact. I'm drawn to this role because it sits right at that intersection — the team is building [specific product or tech from the job posting], which is exactly the scale I want to work at next, and the direction you're moving in [name one specific thing you researched] is where I want to grow."

Why it works: it's a deliberate arc, not a resume recital; every claim carries a number; and the ending proves you did homework on the company. Don't start with your name, don't dump your whole career, and never read from notes.$q$ WHERE id = 'tell-me-about-yourself';

UPDATE public.questions SET model_answer = $q$Frame it as a pull toward the new opportunity, never as a push away from your current place. No badmouthing — even a justified complaint reads as a risk to the interviewer. If the situation is sensitive (layoffs, restructuring, a bad manager), say the neutral truth: "the role was restructured" or "the company shifted direction" — and move on to what you want.

Example answer: "I've learned a lot at [Company] — I grew from mid-level to senior and spent the last year leading our billing migration. The honest reason I'm looking is that the problems I want to work on next are outside the scope there: [Company] has slowed its investment in [area], and I want to be somewhere still scaling that space, with the technology and team to match. This role is a deliberate next step for me — I'd be doing [specific work] at the kind of scale I want to operate at."

What to avoid: never blame people, never say "nothing" (that implies you haven't thought about it), and never volunteer salary or conflict details you weren't asked about. One clean sentence on the past, the rest on the future.$q$ WHERE id = 'why-leaving';

UPDATE public.questions SET model_answer = $q$Answer in terms of behaviours you want, not a personality you're vaguely hoping for. Describe the manager who helped you grow and what they did concretely — that gives the interviewer a clear picture of how you like to be managed and shows self-awareness.

Example answer: "The manager I've grown most under gave me three things consistently: clear context instead of just assignments — I knew why a task mattered, not only what to do; honest feedback delivered quickly rather than saved for a review cycle; and room to make my own decisions, with mistakes treated as learning, not blame. That's what I'm looking for: someone who sets crisp expectations, shares the bigger picture so I can prioritise well, and holds a high bar while being direct. I'm not looking for a manager who micromanages, and I don't need one who's absent — I want a partner who pushes my thinking and unblocks me when I'm stuck."

Why it works: naming the behaviours ("feedback quickly, context always, ownership with safety") tells the interviewer exactly how to manage you from day one — which is a genuine, practical answer, not flattery.$q$ WHERE id = 'describe-your-ideal-manager';

UPDATE public.questions SET model_answer = $q$Talk about how you operate in practice: your preferred way of getting work, communicating, and collaborating — not a list of vague adjectives.

Example answer: "I work best in small, autonomous teams where ownership is clear. My ideal mode is being handed a fuzzy problem and trusted to scope it, then checking in at the right cadence rather than on a fixed schedule. I write things down — design docs, short ADRs, one-line status notes — because it keeps async work moving and makes my thinking reviewable. I'm a morning person and protect deep-work time for design and debugging, but I'm responsive on chat and happy to jump on a call when something is time-sensitive. In a team I'd rather over-communicate than leave ambiguity — a message that's slightly too much information has never caused an incident."

Why it works: it answers the real question behind the question — "will this person be easy to work with, and how?" Concrete habits (writing things down, protecting focus time, quick status) are what interviewers can actually verify against the team's norms.$q$ WHERE id = 'describe-your-working-style';

UPDATE public.questions SET model_answer = $q$Pick three words that are true, distinctive, and each backed with a one-line proof. Avoid the generic trinity (hard-working, dedicated, passionate) — everyone says those and they carry no signal.

Example answer: "Pragmatic, thorough, and steady. Pragmatic — I look for the simplest solution that gets real value out the door rather than the cleverest one, which is why I'm good at cutting scope to what matters. Thorough — I'm the person who writes the migration plan, checks the rollback path, and catches the edge cases before they become incidents. And steady — under pressure or across a long quarter I keep a consistent pace and keep the people around me calm. If you asked my teammates, they'd probably add 'reliable' — I do what I say I'll do."

Why it works: each word is immediately attached to evidence, and "reliable" lands because it's the one a team can actually confirm. Pick words that match the role — if the job is customer-facing, swap a word for something like "clear."$q$ WHERE id = 'describe-yourself-in-three-words';

UPDATE public.questions SET model_answer = $q$Say what you've done successfully and your preference, then anchor it to how you'll work well either way. The honest truth most interviewers respect: all three can work if the norms are clear and intentional.

Example answer: "I've worked effectively in all three, so the honest answer is: it depends on the team's default, and I'll match it. If I had to pick, hybrid with flexibility is where I do my best work — I get deep-focus time at home for design and debugging, and I value in-person time for onboarding, pairing, and the informal conversations that build trust. What matters most to me isn't the mode itself — it's that the mode is consistent and intentional: clear norms for async communication, written decisions, and timezone awareness. If the company is primarily in-office, I'm glad to be in the office for it; I just want to know the rhythm so I can plan around it."

Why it works: it shows flexibility (interviewers hear "I'll fit your culture"), but it also gives them something concrete to check — you care about communication norms, which suggests you'll be an easy teammate in whatever setup they run.$q$ WHERE id = 'do-you-prefer-remote-or-office';

UPDATE public.questions SET model_answer = $q$Always ask 2–4 real questions. This is your strongest chance to leave an impression and to test the role. The best set to adapt:

1. "What does success look like for this role in the first six months?" — signals execution focus and gets you concrete expectations.
2. "What's the biggest challenge the team is facing right now?" — shows you care about the work and gives you something to reference in a thank-you note.
3. "How do decisions get made here, and who owns technical direction?" — tells you about autonomy and hierarchy.
4. "What's something the team has shipped recently that you're proud of?" — surfaces culture and priorities.

Avoid: questions you can answer from the job description, asking about salary as your first question, anything implying you've done zero research, and over-asking about vacation/perks before you've shown you care about the work. Match the room — save the deep technical questions for the technical interviewers.$q$ WHERE id = 'questions-for-us';

UPDATE public.questions SET model_answer = $q$Give a range anchored in market data, not a single number, and keep the whole package in view — base, bonus, equity, and the role's growth. The strongest format:

"Based on my research — I looked at comparable roles at [comparable companies] — and where my current package is, I'd be looking for a base in the range of [X] to [Y]. I'm also factoring in the total package, so I'm open to discussing how equity and bonus balance against base. If there's a set band for this role, I'd be happy to align with it — and I'm flexible for the right role, because the work here is the main draw."

If you're asked before the role is clear: "I'd love to understand the full scope and level of the role first — could you share the band you're working with, and I'll tell you if we're aligned?"

What to avoid: anchoring too low, quoting a single round number, saying "whatever the range is," or pretending you have no expectations. A range with a defensible basis reads as professional; evasiveness reads as unprepared.$q$ WHERE id = 'salary-expectations';

UPDATE public.questions SET model_answer = $q$Give a concrete arc that shows ownership, routine, and judgment — not a list of tools. The interviewer wants to know how you organise a day, where your attention goes, and how you balance deep work with collaboration.

Example answer: "A typical day in my last role: I'd start by skimming the overnight alerts and the PR queue — I owned the checkout service, so I'd triage anything that came in before planning my own work. Mornings were deep work: I was mid-way through the payment migration, so I'd spend a couple of hours on the next stage — writing the adapter, updating the feature flags. After lunch came collaboration: a standup, then pairing with a junior on a task I'd scoped, then reviewing two or three PRs with the design in mind. I protected an hour in the afternoon for documentation or incident follow-ups. The thread through all of it: I treated the health of the service as my responsibility, not just my tickets."

Why it works: it shows you plan proactively, you own an area rather than completing tickets, and you invest in the people around you — all with a believable, human rhythm.$q$ WHERE id = 'walk-through-your-last-role';

UPDATE public.questions SET model_answer = $q$Pick two real strengths, each with concrete evidence — ideally one technical and one interpersonal, both relevant to the role. Never list three generic adjectives.

Example answer: "Two strengths I'd lead with, with receipts. First, delivering under ambiguity — in my last role I took a vague brief to 'make checkout more reliable' and turned it into a four-stage migration plan with a measurable target; we cut failed payments by 2.3 points. Second, teaching and unblocking others — I ran the team's incident post-mortems and mentored two juniors, one of whom was promoted afterwards. Both come from the same habit: I break messy problems into clear, reviewable steps, then keep the momentum myself instead of waiting to be told."

Why it works: strengths without evidence are just adjectives. Naming the behaviour that produces both strengths ("breaking messy problems into reviewable steps") makes the answer feel coherent and self-aware rather than rehearsed.$q$ WHERE id = 'what-are-your-strengths';

UPDATE public.questions SET model_answer = $q$Answer with the team norms you want, each tied to a reason — it shows you've thought about what makes teams effective, and it tells the interviewer what you'll contribute to the culture.

Example answer: "I look for three things. High standards with psychological safety — people who push each other's work in review but treat mistakes as information, not blame. Real ownership — a team where you can say 'this is my area' and have the authority to change it, not just be handed tickets. And a bias toward communicating — written decisions, clear priorities, and people who'd rather over-share context than hoard it. I've seen what a team with those norms can ship, and I want to contribute to that kind of environment rather than inherit a firefighting culture."

Why it works: every value is paired with what it produces (better reviews, faster decisions, fewer fires), and the phrasing invites a follow-up — the interviewer will want to tell you whether this team has those norms, which turns the question into a real conversation.$q$ WHERE id = 'what-do-you-look-for-in-a-team';

UPDATE public.questions SET model_answer = $q$The formula that reliably lands: a real weakness (not a disguised strength), a concrete situation where it showed up, the system you built to mitigate it, and the measurable improvement since. Own it with a story, then close with the fix.

Example answer: "My honest weakness is that I have a tendency to over-invest in polish — I can spend more time than I should making something feel finished when it already meets the bar. I saw it cost me on a project where I was late asking for review because I wanted the code to be 'ready first.' The system I've built since: I time-box polish, share work-in-progress PRs early even when they're imperfect, and I keep a checklist that separates 'good enough to ship' from 'nice to have.' It's made my review loops faster and caught real design issues earlier — over the last two quarters my PRs have been smaller and merged faster because I'm showing my work sooner."

Why it works: the weakness is believable, the story is specific, and — crucially — you never claim to have fixed it overnight; you describe a durable system with a result the interviewer can believe.$q$ WHERE id = 'what-is-your-greatest-weakness';

UPDATE public.questions SET model_answer = $q$Answer with trajectory, not a title. Interviewers want to know you're ambitious in a way that aligns with the role and the company — deep growth, not "your job, just in five years."

Example answer: "In five years I'd like to be a senior engineer who owns a meaningful area of the system end to end — the person the team trusts with the hardest problems, and who also helps grow the people around them. I'm not tied to a specific title; I'm tied to depth and impact. This role is the step that gets me there: it gives me [specific exposure — large-scale systems, technical leadership, product ownership] that I don't have today, and I'd want that growth to happen at a company where I can make a long-term commitment."

Why it works: it's about growing your impact (and helping others), which is what any good manager wants, and it explicitly connects your five-year ambition to this role — the interviewer leaves knowing you see a future here, not a stepping stone.$q$ WHERE id = 'where-do-you-see-yourself-in-five-years';

UPDATE public.questions SET model_answer = $q$Show the role sits at the intersection of what you're already good at and what you want to learn next — a deliberate next step, not "it was the first opening I saw." Name the skills it exercises that you have, and the two or three things you want to grow into.

Example answer: "The role is a real intersection for me. The things I'm strongest at — building reliable backends, debugging distributed systems, mentoring junior engineers — are exactly what this position is asking for day one. And it has two things I haven't had a chance to own yet: [specific responsibility #1] and [specific responsibility #2], which are the direction I want my career to go. I've also been following the team and the way you [specific thing from your research — a product decision, a technical approach, a blog post], and that's genuinely where I want my next role to take me. So it's less 'this job is available' and more 'this is the deliberate next step I was looking for.'"

Why it works: it reads as intentional and self-aware, it proves you researched the role, and it gives the interviewer a clean way to sell you on the team — because you've already told them what you want.$q$ WHERE id = 'why-are-you-interested-in-this-role';

UPDATE public.questions SET model_answer = $q$Frame it as a move toward something, never away from something. Acknowledge the transition honestly, connect your past strengths to the new field, and show you've been building the skills — and that you know the first year means learning fast.

Example answer: "This is a move toward something, not away from anything. My background in [old field] gave me skills that carry over directly — [transferable strengths: attention to detail, systems thinking, working with non-technical stakeholders]. Over the last [year/six months] I've been deliberately building the technical foundation for this change: [name specific courses, self-taught projects, or work you've done], and I've genuinely enjoyed the problem-solving in a way that tells me this is the direction I want to commit to. I know the first year in a new field means being humble and learning fast — that's exactly the situation I want to put myself in, and I'd bring the transferable strengths plus the hunger of someone who chose this path."

Why it works: it owns the change with confidence, converts your old experience into an asset instead of apologising for it, and pre-empts the interviewer's biggest doubt (will they adapt?) with a plan and an attitude.$q$ WHERE id = 'why-are-you-making-a-career-change';

UPDATE public.questions SET model_answer = $q$Give three specific, in-order reasons: the problem space, how the company works, and the team/direction — each grounded in real research. Vague flattery is the fastest way to fail this question.

Example answer: "Three reasons, in order of importance. First, the problem space — I've used [product or feature] and the way you [specific detail], and it's the kind of problem I want to be deep in: [high-scale, technically interesting, user-facing]. Second, how the company works — I read [engineering blog, public post-mortem, description of your process] and the way you [specific practice] is something I want to operate under every day; it matches how I like to work. Third, the team — from what I've gathered, [specific signal about the team's direction or recent work]. I'm not applying to a company in general, I'm applying to this specific intersection — that's why it's my first choice."

Why it works: "in order of importance" makes it sound considered, and every reason is checkable — the interviewer will think "this person actually did their homework," which immediately separates you from most candidates.$q$ WHERE id = 'why-do-you-want-to-work-here';

-- Behavioral

UPDATE public.questions SET model_answer = $q$Use STAR (Situation, Task, Action, Result) and make the conflict substantive — a technical disagreement or a difference in approach, not a personality clash. The interviewer is listening for how you handle disagreement: evidence over ego, directness, and repair.

Example answer: "Last year a teammate and I disagreed on whether to rewrite our legacy sync service or patch it. He wanted the rewrite; I argued for patching, because the rewrite risked a quarter of downtime. It was tense for a few days — we'd stopped talking about it and were both working around it. The turning point was when I stopped arguing and proposed we settle it with data: we spent a day instrumenting the sync to count the actual failure classes and their cost. The evidence showed 70% of the failures came from two code paths a targeted fix could address in two weeks — which changed his mind, and mine too on the long game. We shipped the targeted fix, then scheduled the rewrite behind it. What I took from it: fight about evidence, not egos, and never let a disagreement sit in your head for more than a day before you talk it out."

Why it works: it shows you can disagree hard without making it personal, that you'll change your own position when the data says so, and that you repair the relationship — the ending about the talk is what makes it a conflict story rather than a logic story.$q$ WHERE id = 'conflict-teammate';

UPDATE public.questions SET model_answer = $q$Interviewers value genuine failure stories with stakes, honest ownership, and a real process change. The pattern: a real miss, a clear-eyed root cause (not blaming others), the corrective action at the time, and a durable habit you still use.

Example answer: "I shipped a feature late and it shipped badly. I under-estimated the data migration, and instead of asking for more time, I kept telling myself I'd catch up — so the team only learned about the slip late. We shipped three weeks late, and the first version had a data issue that needed a hotfix. The root cause was mine: I optimised for not disappointing people in the short term and gave them fuzzy updates instead of honest ones. Afterward I changed how I work: I publish a one-line status on anything longer than two weeks, I flag slips the day I see them rather than the day they become unavoidable, and I break estimates into the risky parts first. I used the new habits on a bigger project the same quarter — no surprises, on time. The failure taught me that honesty about progress early is what actually builds trust."

Why it works: the failure is real and has consequences, the blame lands exactly where it belongs (on you, cleanly), and the process change is concrete and current — not "now I try harder."$q$ WHERE id = 'failure-story';

UPDATE public.questions SET model_answer = $q$Pick a goal that's genuinely big for you, quantify it, and show the structure that made it reachable — measurement, milestones, and a willingness to adjust course. The interviewer wants to see ambition paired with execution discipline, not just motivation.

Example answer: "At the start of last year I set the goal of cutting our checkout error rate from 3.4% to under 1.5% in two quarters — a number the team hadn't moved in two years. It was ambitious because it meant changing a system we'd been told was 'good enough.' I broke it into stages: first instrument the failure funnel so we could actually see where orders were lost; then attack the top three failure classes; then re-architect the retry path that caused the biggest silent losses. We finished at 1.1%, under my target. What made it work wasn't effort — it was structure: a measurable target, a public tracker, and a milestone every two weeks that forced a decision to either double down or change course."

Why it works: the goal is specific and quantified, the method is demonstrated (measure → fix → re-architect), and the ending explains the mechanism that made ambition work — structure, not grit.$q$ WHERE id = 'ambitious-goal-you-set';

UPDATE public.questions SET model_answer = $q$The interviewer wants to see prioritisation and honesty, not heroics. Show that you made the trade-off explicit, got alignment, and protected the truly critical work.

Example answer: "A sprint had two things that both had to happen: the billing migration deadline and a critical security fix the auditors needed. Both were labelled 'top priority.' I didn't try to do both at half speed. I laid out the trade-off in one short message to my manager and the PM: here's the real capacity, here's what each slips by if we don't prioritise, here's my recommendation — the security fix goes first, and I'll keep the migration warm with a dedicated hour a day so it doesn't lose context. They approved that split. I shipped the security fix on time, and the migration landed two weeks later. The lesson I use every day: when everything is urgent, the job is to make the trade-off explicit and own a recommendation instead of waiting for someone else to resolve it."

Why it works: you surface the conflict rather than quietly sacrificing one, you give decision-makers what they need (numbers, options, a recommendation), and the outcome shows both priorities survived — no heroics, no failure.$q$ WHERE id = 'competing-priorities';

UPDATE public.questions SET model_answer = $q$Pick a decision where the data genuinely changed the outcome. Show the arc: hypothesis or debate → you got the data → the numbers pointed a direction → you acted → result. Mention the risk you weighed, not just the win.

Example answer: "I made a case to move our queue processing from on-demand to batching, which the team was sceptical about. Instead of arguing, I instrumented the current pipeline for a week and built a small simulation from real traffic: batch size against latency, cost, and failure rate. The data showed batching would cut compute cost by about 38% while keeping p99 latency under our target — but only if we handled retries carefully. I presented the numbers, the risk, and the rollback plan, and we shipped it behind a feature flag. The result was the expected cost saving with no regression. Since then, whenever a debate has no obvious answer, my default is to get the data before the meeting rather than during it."

Why it works: it demonstrates the whole skill — forming a question, gathering evidence, weighing trade-offs, de-risking the change, and measuring the outcome. The closing habit ("data before the meeting") shows it's how you work, not a one-off.$q$ WHERE id = 'data-driven-decision';

UPDATE public.questions SET model_answer = $q$The interviewer wants to know you can handle pressure from outside the team without escalating into conflict. Show empathy for what the stakeholder is actually under, plus a concrete technique you used to change the dynamic.

Example answer: "A stakeholder kept pushing for a feature he wanted in a single release, and every update I gave, he heard as 'we're falling behind.' The relationship degraded until we both dreaded the status call. I changed my approach: I stopped sending status and started sending decisions — a short 'here's what changed, here's the trade-off, here's what I need from you' brief before each call. I also asked him directly what he actually needed from me, and learned he was defending his own timeline to his leadership. Once I gave him ammunition — dates, risks, and a clear plan — the tension went. The lesson: difficult stakeholders are usually people under pressure, and giving them the tools to defend your shared work fixes more than nicer emails ever will."

Why it works: it reframes the problem (pressure, not personality), names a specific technique (decision briefs, one-on-one), and ends on a transferable insight — exactly the shape interviewers look for in leadership-under-pressure stories.$q$ WHERE id = 'difficult-stakeholder';

UPDATE public.questions SET model_answer = $q$Keep it professional and substantive — disagree about approach, not personality, and show you found the common ground. The interviewer is checking your emotional maturity and whether you can be disagreed with without it becoming personal.

Example answer: "A colleague and I disagreed about test strategy on a shared service — she wanted comprehensive integration tests, I wanted unit-level focus for speed. We were both right in different ways, and it was stalling the work. I proposed we split the difference by value: fast unit tests for pure logic, integration tests for the two flows where they'd caught real regressions, and a single contract test for the API boundary. We tried it, and the build went from twelve minutes to four with no regression in the following quarter. What I learned is to look for the constraint behind the other person's position — she'd been burned by an integration bug, I'd been burned by slow builds — and to design the solution that addresses both fears rather than winning the argument."

Why it works: it shows you can disagree with a peer, find the reasoning behind their stance, and produce a third option that satisfies both — the "constraint behind the position" insight is what makes this answer feel senior.$q$ WHERE id = 'disagreement-with-a-colleague';

UPDATE public.questions SET model_answer = $q$Show you can make complex ideas land for non-experts by using the audience's frame of reference. Pattern: the customer-visible problem → an analogy they trust → detail only when asked. Avoid jargon entirely in the main story.

Example answer: "I had to explain a distributed transaction design to our product team — people who cared about outcomes, not two-phase commit. So I didn't start with the protocol. I started with the customer-visible problem: 'if we split the payment and the order, one can succeed and the other can fail — that's the bug you can't see.' Then I used an analogy they already trusted — booking a flight and a hotel as a single reservation, where the whole booking stands or falls together. Only then did I show the trade-off in business terms: a slight delay in confirmation in exchange for much stronger guarantees. The PM then asked exactly the right follow-up questions, which told me the message had landed. I've used the same pattern since: problem first, analogy second, detail only when asked."

Why it works: it demonstrates audience-awareness, a clear technique, and evidence of success (the PM's questions improved) — and it's a story any interviewer recognises as a core senior skill.$q$ WHERE id = 'explained-something-complex';

UPDATE public.questions SET model_answer = $q$The interviewer wants to see you convert feedback into a concrete change with a result — not just "I appreciated it." Show the uncomfortable part honestly, then the system you put in place.

Example answer: "My manager told me I wasn't visible enough — I did good work but didn't influence decisions because I wasn't in the rooms, and my updates were too quiet. Honest feedback; it stung, and it was fair. I turned it into a concrete plan: I started writing a short weekly note to the broader team — 'what I'm working on, what I need' — I volunteered to present the design review for my project, and I committed to sharing an opinion in at least one meeting a week, even if it meant being wrong sometimes. Within a quarter I was being looped into decisions before they happened rather than after. That feedback changed the trajectory of my role, and it's why I now ask for this kind of input proactively."

Why it works: you don't defend yourself, you take action the same week, the actions are specific and observable, and the outcome is measured by a change in behaviour (being looped in earlier) — plus it ends with a habit that shows growth.$q$ WHERE id = 'feedback-into-action';

UPDATE public.questions SET model_answer = $q$Own the mistake fully, show the moment you realised, and describe the fix plus the process change that made it unrepeatable. The key: tell people before they find out, and make the correction a system, not a promise.

Example answer: "A mistake I made: I merged a migration change without running the full performance test, because it was 'the same as last time.' It caused a small but visible slowdown under peak load. I owned it immediately — I told the team the same day, reverted with a feature flag, and ran the test I'd skipped, which caught a real index regression. I wrote the post-mortem myself, added the performance test to the merge checklist, and shared the lesson at our retro so nobody repeated it. The fix was in by the next day. The two things I did right after getting it wrong were: I told people before they found out, and I made a process change so the mistake couldn't happen silently again."

Why it works: the mistake is plausible and small enough to be believable, the response is textbook — immediate disclosure, containment, root cause, and a durable guardrail — and it never blames anyone else.$q$ WHERE id = 'mistake-you-made-and-handled';

UPDATE public.questions SET model_answer = $q$Pick a project with real ownership and measurable impact. The interviewer wants to hear what YOU did specifically, the problem's difficulty, and the outcome in numbers — not a team summary.

Example answer: "The project I'm proudest of is rebuilding our payment retry pipeline. It was a system nobody owned — eighteen months of accumulated logic — and it was failing silently: customers were charged twice or not at all, and we had no visibility. I took it over end to end: mapped the failure modes, designed a state-machine retry with idempotency keys, instrumented everything, and migrated traffic behind a feature flag with an automatic rollback. The result: chargebacks dropped by about 60%, we could finally see every failed payment, and payment-related support tickets fell off a cliff. I'm proud of it because it wasn't a flashy feature — it was invisible infrastructure that made the company's money and its customers' trust measurably safer."

Why it works: it's specific about the technical work (idempotency keys, feature flags, rollback), it quantifies the impact, and the "why I'm proud" ending shows maturity — you value reliability over visibility.$q$ WHERE id = 'project-you-are-proud-of';

UPDATE public.questions SET model_answer = $q$The interviewer wants to see flexibility plus negotiation, not martyrdom. Show that when scope moved, you re-planned instead of reacting — and delivered the critical part on time.

Example answer: "Halfway through building a reporting feature, the requirements changed: the client wanted the data filtered by region, which changed the data model and the backfill. I had three choices — push back, ignore it, or absorb it. Instead, I did a scoping pass in a day, then came back with numbers: here's what the change costs, here's what I can keep, here's my recommendation to stage it — deliver the core report first, then region filtering as phase two, which reuses the schema work. We agreed on that, delivered the core on the original date, and shipped region support a sprint later with no surprises. The habit I keep: when scope changes, respond with a plan and a trade-off, never just a shrug or a silent yes."

Why it works: it treats a scope change as a negotiation with real options, keeps the most important commitment (the original date for the core), and ends with a principle that signals how you'd behave on their team.$q$ WHERE id = 'requirements-changed-mid-project';

UPDATE public.questions SET model_answer = $q$Pick a team failure where you're honest about your own part, then focus on the process fix. Avoid "it was all their fault" and avoid being the lone hero. The interviewer wants to see how you handle shared accountability and how you make the team better afterward.

Example answer: "We missed a major launch because two conflicting integrations had been allowed to pile up, and nobody wired them together until the last week. It was a team failure, not one person's — and in the post-mortem we said so honestly, no blame but no excuses either. I took on turning that into a process change: we built a continuous-integration pipeline with the two systems wired together from day one, added an 'integration risk' flag any engineer could raise on the board, and ran a demo every two weeks where the whole system actually executed. We never missed a launch for that reason again. What I took from it: a failure that hits the whole team is a process problem, and the fix has to be a process change — not a promise to try harder."

Why it works: it's honest about collective failure, you claim a real share of the fix rather than the credit, and the outcome is a durable mechanism you helped install — the strongest possible answer to "how do you handle team failure."$q$ WHERE id = 'team-failed';

UPDATE public.questions SET model_answer = $q$Asking for help is the point of this question — interviewers are checking that you can be vulnerable, that you don't spin in private, and that you frame requests well. Make the lesson land: asking early is leverage, not weakness.

Example answer: "I'm normally the person who figures things out — and that's exactly why I once lost two days fighting a memory leak instead of asking for help. I finally asked a colleague who'd seen it before, and he pointed me at the root cause in about twenty minutes. I felt the cost of my pride. Since then I've set a rule: if I'm stuck for more than a couple of hours and can't state a hypothesis, I find a teammate — and I frame it as 'here's what I tried, here's what I think, can you check my thinking?' That framing makes it a fast question instead of a big ask, and it made the whole team more collaborative, because asking early became normal. Asking for help isn't a weakness — it's a leverage move."

Why it works: the story is honest about the cost, the rule is concrete and usable, and the framing trick ("here's what I tried") shows you respect other people's time — exactly what interviewers want to hear about how you ask.$q$ WHERE id = 'time-you-asked-for-help';

UPDATE public.questions SET model_answer = $q$This is a judgment-under-uncertainty story: disagree with conviction, commit once decided, and make your dissent useful. Never tell a story where you were right and everyone else was stupid.

Example answer: "Our team decided to migrate to a new data pipeline that I believed was premature — the old one worked, the migration was risky, and the stated benefit didn't justify it. I said so, with reasons, in the design review. The decision went the other way anyway. Rather than going quiet or fighting it, I asked for two things: a clear rollback point and a way to measure success. I kept raising genuine risks in reviews, flagged the first concrete issue I saw, and helped make the migration better even though I'd voted against it. When it hit exactly the kind of problem I'd flagged, we rolled back cleanly and the team reconsidered with better data. What I learned: disagree with conviction, commit once the decision is made, and make your dissent useful — rollback plans and metrics help the team more than being right."

Why it works: it shows you'll speak up (leaders need that), that you're not petty when overruled, and that you convert disagreement into risk-management — the rollback plan is the detail that makes this answer stand out.$q$ WHERE id = 'time-you-disagreed-with-a-decision';

UPDATE public.questions SET model_answer = $q$Show a deliberate learning method, not "I just Googled stuff." Name the constraint (the deadline), the plan, the small wins, and the people you used wisely.

Example answer: "Last year I was asked to take over an observability stack I'd never touched — with a production incident expected within the month. I made a rapid-learning plan: I read the official docs, built a toy setup locally, and picked two people in the org who actually knew the stack, booking thirty minutes with each to learn their mental model and their most common failure modes. I also set a personal target — I had to be able to reproduce a stuck-at-100%-CPU dashboard scenario from scratch within a week. I was productive on the stack by week two and handled my first on-call incident end to end in week four. The trick wasn't raw speed — it was deliberately choosing the smallest expert set and leaning on people who already had the scar tissue."

Why it works: it shows a repeatable method (docs + local practice + targeted experts + a test goal), a believable timeline, and the maturity to admit you relied on others rather than claiming instant mastery.$q$ WHERE id = 'time-you-learned-something-quickly';

UPDATE public.questions SET model_answer = $q$The interviewer wants to see you grow people, not just be nice. Show a concrete, structured approach with a visible outcome and what mentoring taught you.

Example answer: "I mentored a junior who was strong at writing code but avoided presenting, because he'd had a bad experience early in his career. Over three months we worked in small steps: he presented one screen of our design in a low-stakes weekly sync, then graduated to the full demo, and I gave him feedback immediately after each one — what landed, what to do differently — so the loop was tight. He ended up leading the demo for our release to a hundred-person audience. The win wasn't just his confidence; the team got a presenter we could rely on. What I learned as a mentor: growth happens in tiny, safe, frequent reps with fast feedback — not in one big 'you'll present next week' push."

Why it works: it shows a mentoring method (small steps, safe environments, immediate feedback) rather than a feel-good story, and the outcome is concrete — he presented to a hundred people — which proves the growth was real.$q$ WHERE id = 'time-you-mentored-someone';

UPDATE public.questions SET model_answer = $q$A missed deadline story must show you surfaced the problem early, owned it, offered options, and changed how you manage risk afterward. Avoid: blaming others, hiding until the last day, or "I just worked harder."

Example answer: "I missed a deadline once, and it taught me how not to miss another. I had promised a reporting feature by the end of the sprint, but a data-quality issue on the source side appeared two days before, and I couldn't ship it in good conscience. I told my manager as soon as I knew — not at the deadline — explained what was wrong, and offered options: ship with a caveat, or take three extra days to fix it properly. We took the three days. What I changed afterward: I stopped treating estimates as promises to be defended and started surfacing risks the moment they appeared, and I always kept a 'what I'll drop if this slips' plan ready. Since then I've hit every deadline I've set, because I now manage the risk window instead of just the date."

Why it works: the miss is honest and has a real cause, you communicated immediately with options, and the system change (surface early, have a drop plan) is durable — the closing line "manage the risk window" is a memorable, senior-sounding takeaway.$q$ WHERE id = 'time-you-missed-a-deadline';

UPDATE public.questions SET model_answer = $q$The strongest version: the feedback was uncomfortable, you resisted at first, and then you made it measurable and verifiably improved. The interviewer is checking for coachability under a genuine sting.

Example answer: "The hardest feedback I got was in a review: 'You're technically strong, but people don't trust your estimates.' It stung because I thought my estimates were good. So I made it measurable — I tracked my own predictions against outcomes for two months, and the data was uncomfortable: I was systematically optimistic, especially on integration work. I changed how I estimate: I separate the risky part from the known part, add explicit contingency, and show my reasoning on the board. Six months later my manager's feedback was that my delivery was the most reliable on the team. The uncomfortable part was that the feedback was right — and the growth started the moment I stopped defending and started measuring."

Why it works: it admits the initial resistance (human and honest), converts the feedback into a data experiment, and the improvement is independently verified by the manager's later feedback — a closed loop that proves coachability rather than claiming it.$q$ WHERE id = 'time-you-received-difficult-feedback';

UPDATE public.questions SET model_answer = $q$Show initiative as noticing a recurring cost and removing it at the root — not "I did extra unasked work." The interviewer wants to see you improve the system, and do it with judgment about where to spend unrequested effort.

Example answer: "Our support team was manually fixing a data-corruption issue that happened weekly — the same twenty tickets a week, the same manual fix, and nobody owned it because it was 'support's problem.' I took a Friday afternoon to trace the root cause: a race condition in a background job. I fixed it in one PR, added a monitoring alert so it couldn't silently recur, and wrote a short post so the fix was understood. Weekly tickets went to zero. Nobody asked me to do it, but the cost of not doing it was obvious once I looked. What I learned is that initiative isn't doing extra work — it's noticing a recurring cost and removing it at the root."

Why it works: the scope is small and well-chosen (root-cause a recurring pain), the outcome is quantified (tickets to zero), and it ends with a definition of initiative that shows mature judgment about what deserves unsolicited effort.$q$ WHERE id = 'time-you-took-initiative';

UPDATE public.questions SET model_answer = $q$Pick a real deadline with real stakes, and show that your performance under pressure came from process — triage, communication, calm method — not just adrenaline. The interviewer is testing how you behave in a crisis, and whether you keep the team informed.

Example answer: "Black Friday weekend for a payments team: at 9am a payment provider went down and retries started piling up — within hours that means failed orders and angry customers. I was the on-call lead. My instinct was to run straight at the retry service, but the first thing I did was triage: I wrote a one-line incident doc, declared the incident window, and listed the three candidate causes with a check to run within twenty minutes for each. We found a provider-side timeout misconfiguration, isolated that traffic, and kept the other 70% of payments flowing. We restored full service in under two hours with zero data loss. For me, working under pressure means slowing down the diagnosis and speeding up the communication — the incident doc and the calm triage mattered as much as the fix."

Why it works: the stakes are real, the method is explicit (contain, list hypotheses, test cheaply), and it names what pressure actually does to you — you slow diagnosis and accelerate communication — which is exactly the self-awareness interviewers are listening for.$q$ WHERE id = 'time-you-worked-under-pressure';

UPDATE public.questions SET model_answer = $q$Pick something you did that was genuinely outside your remit but high-value, and explain the judgment call: why it was worth doing, how you got buy-in, and what it produced. Avoid claiming you saved the company single-handedly.

Example answer: "We were about to launch a feature, and during my code review I noticed a bug in the onboarding flow that would have confused new users — but it wasn't my area and nobody had flagged it. I could have stayed in my lane. Instead I wrote a minimal repro, raised it with the team that owned it, and offered to pair with them on the fix. It went out before launch. The reason I mention it isn't the bug — it's the pattern: I treat the boundary of my job description as 'where I'm accountable,' not 'where I stop looking.' That attitude usually finds the cross-cutting problems nobody owns, and it's how I've ended up taking on the higher-impact work in every team I've been on."

Why it works: the example is believable and low-drama, but the insight is the point — you reframe beyond-your-role work as seeing cross-cutting problems and helping without being asked, with proper buy-in rather than trespassing.$q$ WHERE id = 'went-beyond-your-role';

-- Interview (non-system-design)

UPDATE public.questions SET model_answer = $q$This question is about method, not memory. Walk a clear, calm loop and say the safety behaviours out loud (incident doc, status updates, rollback):

1. Contain first, diagnose second — check whether you can stop the bleeding with a feature flag, a rollback, or throttling before going deep. Containment protects customers and buys you time.
2. Reconstruct the change timeline — the most common cause of an incident is a recent deploy or config change. Look at deploys, feature flags, and data changes in the window before it started. This is usually where the root cause lives.
3. Read the system outside-in — dashboards for latency, errors, and saturation first, then logs, then traces. Correlate: what changed at the same time as the first symptom?
4. Form a hypothesis you can test cheaply — state it out loud, write it in the incident doc, and confirm or kill it with one targeted check, not a firehose of exploration.
5. Fix, verify, post-mortem — make a rollback-ready change, confirm the metrics recover, then write the timeline and the analysis of what let this slip through — not just the root cause.

Interviewers want to see you declare an incident doc, communicate status, and be willing to roll back. Calm method beats clever guessing.$q$ WHERE id = 'debug-production';

UPDATE public.questions SET model_answer = $q$Walk the time and space complexity of your own work, then justify the trade-offs. The interviewer is not testing whether you can recite a bound — they're testing whether you can derive it from your actual code and defend the choices.

The pattern:
1. State the complexity. "The core operation is O(n log n) — the sort dominates, and the pass over the array is O(n)."
2. Explain it from the structure. "We sort first, which is n log n, then a single linear pass — so the sort is the ceiling. Space is O(n) in the worst case because I keep a hash map of the elements."
3. Justify a trade-off. "I chose the sort even though a counting approach is O(n), because the problem needed ordering anyway, and I benchmarked it — on our input sizes (tens of thousands of elements), the sort was faster in practice despite the worse bound. The one place I traded memory for speed is the hash map: it uses O(n) space but turns each lookup from O(n) to O(1)."

What makes the answer strong: you can re-derive the bound from the code you just wrote, you're honest about constants and practice vs. theory, and you can name at least one real trade-off you made and why.$q$ WHERE id = 'explain-complexity';

UPDATE public.questions SET model_answer = $q$Explain the problem, then the trick, then the details — and always start with why naive hashing breaks.

The problem: with plain modulo hashing, adding or removing one server re-maps almost every key — because 1/N of keys move for each node change, and that hits most of your cache. Consistent hashing ensures that when servers change, only a small fraction of keys move.

The idea: place servers and keys on the same circle (the hash space 0..2^32). Each server is placed by hashing its name several times into different positions — these are virtual nodes. A key hashes once, then walks clockwise to the first server it hits. Remove a server and only the keys in its arc move to the next server — roughly 1/N of the keys. Add a server and it only claims the keys in its new arcs.

Details worth mentioning: virtual nodes fix the imbalance you get when real nodes don't land evenly on the circle; you can give hot servers more virtual nodes to weight them; and virtual nodes also mitigate the worst case where one server ends up owning a huge arc. Real-world uses: distributed caches like Memcached, load balancers, and Cassandra's token ring.

Close with a trade-off: it adds bookkeeping and a little extra hashing, in exchange for making membership changes cheap — which is the right deal when servers come and go.$q$ WHERE id = 'explain-consistent-hashing';
