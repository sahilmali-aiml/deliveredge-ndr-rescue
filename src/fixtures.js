import { minute } from './cases.js';

// All names, locations, replies and timings are fictional. Times share one demo clock.
const examples = [
  {
    stage: 'contact',
    script: Object.freeze({
      reply: 'It’s Maple Heights, B Wing, Flat 402. Could you deliver tomorrow between 2 and 5 pm? Please use the east gate.',
      address: '402, B Wing, Maple Heights, Garden Road, Thane',
      slot: 'Tomorrow, 2 pm – 5 pm',
      instructions: 'Use the east gate.',
    }),
    name: 'Aarav Shah', city: 'Thane', street: '402, B Wing, Garden Road', minutes: -12,
    reason: 'Address incomplete', attempts: 2,
    reply: 'Flat 402, B Wing. Please use the east gate.',
    change: 'Use the east gate for delivery.',
    action: 'Confirm the building name',
    explanation: 'The customer confirmed the flat and wing, but the building name is still missing. Ask for it before scheduling another attempt.',
    draft: 'Hi Aarav, could you confirm the building name for Flat 402, B Wing? We’ve noted your request to use the east gate.',
  },
  {
    name: 'Meera Nair', city: 'Kalyan', street: '16, Blossom Court', minutes: -5,
    reason: 'Customer unavailable', attempts: 1,
    reply: 'I no longer need this parcel. Please return it.',
    change: 'Refuse delivery. The parcel is no longer needed.',
    action: 'Review the refusal',
    explanation: 'The customer declined this parcel. Keep it out of the retry queue and review the return request.',
    refusal: true,
  },
  {
    name: 'Kabir Joshi', city: 'Mumbai', street: '22, River Lane', minutes: 8,
    reason: 'Customer unavailable', attempts: 1,
    reply: 'Can you come after 6 pm today?',
    change: 'Deliver after 6 pm today.',
    action: 'Check evening availability',
    explanation: 'The requested time is outside the original slot. Check courier availability before offering an evening delivery.',
    draft: 'Hi Kabir, we’ve noted your request for delivery after 6 pm. We’ll check whether an evening slot is available.',
  },
  {
    name: 'Sara Khan', city: 'Pune', street: 'A-7, Lake Plaza', minutes: 18,
    reason: 'Access restricted', attempts: 2,
    reply: 'Please call me when you reach the main gate.',
    change: 'Call on arrival at the main gate.',
    action: 'Review gate instructions',
    explanation: 'The courier could not enter the building. Confirm the meeting point with the customer.',
    draft: 'Hi Sara, can you meet the courier at the main gate if they call on arrival?',
  },
  {
    name: 'Dev Patel', city: 'Navi Mumbai', street: '301, Palm Heights', minutes: 26,
    reason: 'No answer', attempts: 1,
  },
  {
    name: 'Ananya Rao', city: 'Thane', street: '5, Sky Court', minutes: 45,
    reason: 'Address incomplete', attempts: 2,
    reply: 'Please call me so I can explain the address.',
    change: 'Request a callback for directions.', hold: true,
  },
  {
    name: 'Rohan Desai', city: 'Mumbai', street: '9, Lotus Grove', minutes: 45,
    reason: 'Customer unavailable', attempts: 1,
  },
  {
    name: 'Isha Kulkarni', city: 'Kalyan', street: '7, Hill Square', minutes: 67,
    reason: 'Access restricted', attempts: 1,
    reply: 'The visitor entrance is on the south side, opposite the park.',
    change: 'Use the south visitor entrance.',
    action: 'Check the entrance instructions',
    explanation: 'The customer supplied a different entrance. Check that it is open during the delivery window.',
    draft: 'Hi Isha, is the south visitor entrance open throughout the day?',
  },
  {
    name: 'Vivaan Bose', city: 'Pune', street: '11, Sun Court', minutes: 85,
    reason: 'No answer', attempts: 3,
  },
  {
    name: 'Nisha Mehta', city: 'Thane', street: '10, Oak Place', minutes: 100,
    reason: 'No answer', attempts: 2, hold: true,
    reply: 'I’m in a meeting. Can someone call me after lunch?',
    change: 'Request a callback after lunch.',
  },
  {
    name: 'Arjun Verma', city: 'Mumbai', street: '23, Coral Row', minutes: 125,
    reason: 'Customer unavailable', attempts: 2,
    reply: 'Tomorrow afternoon would be better for me. Is that possible?',
    change: 'Request tomorrow afternoon.',
    action: 'Check tomorrow’s slots',
    explanation: 'The requested date differs from the original delivery date. Verify availability before confirming a change.',
    draft: 'Hi Arjun, we’ll check if tomorrow afternoon is available and get back to you.',
  },
  {
    name: 'Tara Singh', city: 'Navi Mumbai', street: '5, Jasmine Gardens', minutes: 160,
    reason: 'No answer', attempts: 1,
  },
];

export function createCases(now) {
  return examples.map((item, index) => {
    const defaults = item.hold ? {
      action: 'Arrange a callback',
      explanation: 'The customer requested a call. Keep the case on hold until the conversation resolves the issue.',
      draft: 'What time would be convenient for a call about your delivery?',
    } : !item.reply ? {
      action: 'Request availability',
      explanation: 'There is no reply yet. Ask when the customer can receive the parcel before arranging a retry.',
      draft: 'When would you be available to receive your parcel?',
    } : {};
    return {
      ...defaults, ...item, id: 'DE-' + (8042 + index),
      state: item.stage === 'contact' ? 'Needs contact' : item.hold ? 'On hold' : item.reply ? 'In review' : 'Awaiting reply',
      dueAt: now + item.minutes * minute,
      failedAt: now - (92 - index * 3) * minute,
      repliedAt: item.reply ? now - (24 + index * 2) * minute : null,
      slot: 'Today, 10 am – 2 pm',
    };
  });
}
