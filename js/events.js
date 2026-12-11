// The six Claude Community event types, matching the official city plates
// (community-assets/02 Event Kit Assets/city-community-assets.skill).
// Labels are exactly as printed on the plates. Build Day is always plain
// "BUILD DAY"; a model/version goes in the optional subtitle field instead.

export const EVENT_TYPES = [
  { key: 'meetup',       name: 'Event / Meetup', label: 'MEETUP',       plate: 'assets/plates/meetup.png' },
  { key: 'workshop',     name: 'Workshop',       label: 'WORKSHOP',     plate: 'assets/plates/workshop.png' },
  { key: 'build-day',    name: 'Build Day',      label: 'BUILD DAY',    plate: 'assets/plates/build-day.png' },
  { key: 'impact-lab',   name: 'Impact Lab',     label: 'IMPACT LAB',   plate: 'assets/plates/impact-lab.png' },
  { key: 'conversation', name: 'Conversation',   label: 'CONVERSATION', plate: 'assets/plates/conversation.png' },
  { key: 'city',         name: 'City',           label: null,           plate: 'assets/plates/city.png' },
];

export const typeByKey = (k) => EVENT_TYPES.find((t) => t.key === k) || EVENT_TYPES[0];

// The label shown on the card. The City plate has no label, so it uses the city name.
export function eventLabel(type, city) {
  return type.label || (city || 'CITY').toUpperCase();
}

// Brand colours: the only three used on the card.
export const BRAND = {
  terracotta: '#D97757',
  ink: '#141413',
  cream: '#FAF9F5',
};
