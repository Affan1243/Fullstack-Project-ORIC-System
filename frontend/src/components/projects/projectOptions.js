export const projectStatuses = {
  PLANNING: ['Planning', 'info'], ACTIVE: ['Active', 'success'], ON_HOLD: ['On hold', 'warning'],
  COMPLETED: ['Completed', 'success'], CANCELLED: ['Cancelled', 'danger'],
};

export const memberRoles = {
  CO_INVESTIGATOR: ['Co-investigator', 'info'], ASSISTANT: ['Assistant', 'neutral'], MEMBER: ['Member', 'neutral'],
};

export const grantStatuses = { PENDING: ['Pending', 'warning'], AWARDED: ['Awarded', 'success'], CLOSED: ['Closed', 'neutral'] };

export const milestoneStatuses = { PENDING: ['Pending', 'neutral'], IN_PROGRESS: ['In progress', 'info'], COMPLETED: ['Completed', 'success'] };

export const taskStatuses = {
  TODO: ['To do', 'neutral'], IN_PROGRESS: ['In progress', 'info'], IN_REVIEW: ['In review', 'warning'], DONE: ['Done', 'success'],
};

export const priorities = { LOW: ['Low', 'neutral'], MEDIUM: ['Medium', 'info'], HIGH: ['High', 'warning'] };
