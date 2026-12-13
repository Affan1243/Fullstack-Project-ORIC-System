export const proposalList = '/proposals';

export const detailPath = (id) => `${proposalList}/${id}`;
export const pdfPath = (id) => `${detailPath(id)}/pdf`;

export const editableStatuses = ['DRAFT', 'REVISION_REQUESTED'];
export const writtenFields = ['abstract', 'objectives', 'methodology'];
export const pdfSizeLabel = (bytes) => bytes < 1024 ? `${bytes} bytes`
  : `${Math.ceil(bytes / 1024).toLocaleString()} KB`;
