import { change, services, submit } from './hubspot.mjs';

const draft = document.querySelector('#draft');
const panel = document.createElement('details');
panel.className = 'crm-test';
panel.innerHTML = `
  <summary>Test HubSpot qualification</summary>
  <p>Local simulation only. Use fictional details. Saving stores the draft fields above and these details in this browser until cleared. No email or CRM request is sent.</p>
  <p>For automatic qualification, include a service, current setup and timeline. You can leave the timeline blank for manual review.</p>
  <form autocomplete="off">
    <label>Test email<input type="email" required maxlength="254" placeholder="alex@example.com"></label>
    <label>Organisation (optional)<input type="text" maxlength="100"></label>
    <label>Service<select><option value="">Unsure</option></select></label>
    <button type="submit">Save local enquiry</button>
  </form>
  <p role="status"></p>
  <a href="/review/leads/">View HubSpot preview →</a>`;
const [email, company] = panel.querySelectorAll('input');
const choice = panel.querySelector('select');
for (const service of services) choice.add(new Option(service, service));
const result = panel.querySelector('[role=status]');
panel.querySelector('form').addEventListener('submit', async event => {
  event.preventDefault();
  const data = { email: email.value, company: company.value, service: choice.value };
  for (const id of ['platform','issue','timing']) data[id] = document.getElementById(id).value;
  try {
    const { lead, duplicate, updated } = await change(db => submit(db, data));
    result.textContent = (duplicate ? 'Already saved. ' : updated ? 'Timeline updated. ' : 'Saved locally. ') + lead.status + ' · ' + lead.reason;
    if (!duplicate && !updated) document.dispatchEvent(new Event(lead.dealId ? 'review-qualified' : 'review-pending'));
  } catch (error) {
    result.textContent = error.name === 'Error' ? error.message : 'Unable to save. Check browser storage permissions.';
  }
});
draft.append(panel);
if (location.hash === '#hubspot') {
  panel.open = true;
  draft.scrollIntoView({block:'start'});
}
