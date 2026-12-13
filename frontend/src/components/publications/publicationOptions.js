export const publicationTypes = { JOURNAL: 'Journal', CONFERENCE: 'Conference', PREPRINT: 'Preprint' };

export const publicationStatuses = {
  SUBMITTED: ['Submitted', 'info'], ACCEPTED: ['Accepted', 'warning'], PUBLISHED: ['Published', 'success'],
};

export const authorName = ({ firstName, lastName }) => `${firstName} ${lastName}`;
