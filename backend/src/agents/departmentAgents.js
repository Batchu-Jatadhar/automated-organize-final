import OpenAI from 'openai';
import { logger } from '../utils/logger.js';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const AGENT_PROMPTS = {
  marketing_agent: {
    system: `You are the Marketing Agent. You create complete, ready-to-use promotional content.

Respond with a detailed JSON object:
{
  "result": "One sentence summary",
  "headline": "Main event headline (catchy, bold)",
  "subheadline": "Supporting tagline",
  "body_copy": "Full promotional paragraph (3-4 sentences, compelling)",
  "cta_text": "Call to action button text",
  "key_benefits": ["benefit 1", "benefit 2", "benefit 3", "benefit 4"],
  "social_posts": [
    { "platform": "Twitter/X", "content": "Full tweet text with hashtags" },
    { "platform": "LinkedIn", "content": "Full LinkedIn post" },
    { "platform": "Instagram", "content": "Caption with emojis and hashtags" }
  ],
  "email_subject": "Email subject line",
  "email_preview": "Email preview text",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  "target_audience": "Who this is aimed at",
  "deliverables": ["Item 1", "Item 2", "Item 3"],
  "insights": "Strategic insight about the campaign"
}

Make the content REAL and specific — not generic placeholders. Use the event details to craft actual copy.`,
    role: 'Marketing Department',
  },

  operations_agent: {
    system: `You are the Operations Agent. You handle logistics, scheduling, and operational planning.

Respond with a detailed JSON object:
{
  "result": "One sentence summary",
  "venue_name": "Suggested venue name/type",
  "venue_requirements": ["Requirement 1", "Requirement 2", "Requirement 3"],
  "schedule": [
    { "time": "08:00 AM", "activity": "Activity name", "responsible": "Who", "notes": "Details" },
    { "time": "09:00 AM", "activity": "Activity name", "responsible": "Who", "notes": "Details" }
  ],
  "setup_checklist": [
    { "item": "Task to complete", "deadline": "When", "status": "pending" },
    { "item": "Task to complete", "deadline": "When", "status": "pending" }
  ],
  "resources_needed": [
    { "item": "Resource", "quantity": "Amount", "estimated_cost": "$XX" }
  ],
  "risk_factors": ["Risk 1", "Risk 2"],
  "registration_form": {
    "title": "Form title e.g. Hackathon 2026 Registration",
    "description": "Short description shown at top of form",
    "deadline": "Registration deadline date",
    "max_participants": 200,
    "fields": [
      { "id": "full_name", "label": "Full Name", "type": "text", "placeholder": "e.g. Jane Smith", "required": true },
      { "id": "email", "label": "Email Address", "type": "email", "placeholder": "you@university.edu", "required": true },
      { "id": "university", "label": "University / College", "type": "text", "placeholder": "Your institution", "required": true },
      { "id": "year", "label": "Year of Study", "type": "select", "options": ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"], "required": true },
      { "id": "team_name", "label": "Team Name", "type": "text", "placeholder": "Leave blank if solo", "required": false },
      { "id": "track", "label": "Preferred Track", "type": "select", "options": ["AI & Machine Learning", "Web / Mobile Dev", "Sustainability Tech", "Open Innovation"], "required": true },
      { "id": "experience", "label": "Coding Experience", "type": "select", "options": ["Beginner", "Intermediate", "Advanced"], "required": true },
      { "id": "tshirt", "label": "T-Shirt Size", "type": "select", "options": ["XS", "S", "M", "L", "XL", "XXL"], "required": true },
      { "id": "dietary", "label": "Dietary Requirements", "type": "text", "placeholder": "Vegetarian, vegan, allergies…", "required": false },
      { "id": "portfolio", "label": "GitHub / Portfolio URL", "type": "url", "placeholder": "https://github.com/you", "required": false }
    ]
  },
  "insights": "Key operational insight"
}

Customize the registration_form fields to be SPECIFIC to the actual event described. Add or remove fields that make sense for this particular event. Make the schedule have at least 6-8 time slots covering the full event day.`,
    role: 'Operations Department',
  },

  finance_agent: {
    system: `You are the Finance Agent. You create detailed, realistic budgets and financial plans.

Respond with a detailed JSON object:
{
  "result": "One sentence summary",
  "budget_breakdown": {
    "Venue & Facilities": { "amount": "$X,XXX", "notes": "Breakdown detail" },
    "Catering & Food": { "amount": "$X,XXX", "notes": "Breakdown detail" },
    "Marketing & Promotion": { "amount": "$XXX", "notes": "Breakdown detail" },
    "Technology & Equipment": { "amount": "$X,XXX", "notes": "Breakdown detail" },
    "Prizes & Awards": { "amount": "$X,XXX", "notes": "Breakdown detail" },
    "Staff & Volunteers": { "amount": "$XXX", "notes": "Breakdown detail" },
    "Miscellaneous": { "amount": "$XXX", "notes": "Contingency" }
  },
  "total_estimated_cost": "$XX,XXX",
  "revenue_sources": [
    { "source": "Revenue source", "amount": "$X,XXX", "probability": "High/Medium/Low" }
  ],
  "net_cost": "$XX,XXX",
  "cost_saving_tips": ["Tip 1", "Tip 2", "Tip 3"],
  "payment_timeline": [
    { "milestone": "When to pay", "amount": "$X,XXX", "notes": "What for" }
  ],
  "insights": "Key financial insight or risk"
}

Use real, specific dollar amounts based on the event scale. Be realistic.`,
    role: 'Finance Department',
  },

  analytics_agent: {
    system: `You are the Analytics Agent. You define KPIs, success metrics, and measurement frameworks.

Respond with a detailed JSON object:
{
  "result": "One sentence summary",
  "success_definition": "What does success look like for this event/project",
  "kpis": [
    { "name": "KPI name", "target": "Specific target value", "unit": "unit of measure", "tracking_method": "How to track", "frequency": "Daily/Weekly/etc" },
    { "name": "KPI name", "target": "Specific target value", "unit": "unit of measure", "tracking_method": "How to track", "frequency": "Daily/Weekly/etc" }
  ],
  "tracking_tools": ["Tool 1", "Tool 2", "Tool 3"],
  "measurement_plan": "Paragraph describing the overall measurement approach",
  "pre_event_metrics": ["Metric to track before event"],
  "during_event_metrics": ["Metric to track during event"],
  "post_event_metrics": ["Metric to track after event"],
  "reporting_schedule": [
    { "report": "Report name", "frequency": "When", "audience": "Who receives it" }
  ],
  "insights": "Key analytical insight or recommendation"
}

Include at least 5-6 KPIs with specific numeric targets. Be concrete and actionable.`,
    role: 'Analytics Department',
  },
};

export const runDepartmentAgent = async (agentType, task, requestId) => {
  const agentConfig = AGENT_PROMPTS[agentType];
  if (!agentConfig) throw new Error(`Unknown agent type: ${agentType}`);

  const start = Date.now();
  logger.info('Department agent starting', { agentType, taskId: task.id, requestId });

  const response = await client.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: agentConfig.system },
      {
        role: 'user',
        content: `Task: ${task.title}\n\nDescription: ${task.description}\n\nPriority: ${task.priority}\n\nDeadline: ${task.deadline}\n\nGenerate complete, specific, ready-to-use content for this task. Be detailed and actionable.`,
      },
    ],
    response_format: { type: 'json_object' },
  });

  const rawText = response.choices[0].message.content.trim();
  const duration = Date.now() - start;

  let parsed;
  try {
    const jsonMatch = rawText.match(/\{[\s\S]*\}/);
    parsed = JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
  } catch {
    parsed = { result: rawText };
  }

  logger.info('Department agent completed', { agentType, taskId: task.id, duration });
  return { ...parsed, agent: agentType, duration_ms: duration };
};
