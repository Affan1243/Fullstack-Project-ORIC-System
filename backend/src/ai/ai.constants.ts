export const topics = {
  'Machine Learning and AI': ['machine learning', 'deep learning', 'neural network', 'computer vision', 'language model', 'artificial intelligence', 'classification'],
  'Data Science': ['data science', 'data analysis', 'statistics', 'data visualization', 'time series', 'data mining', 'forecasting'],
  'Bioinformatics': ['bioinformatics', 'genomics', 'gene expression', 'sequence analysis', 'proteomics', 'transcriptomics'],
  'Public Health': ['public health', 'epidemiology', 'telehealth', 'primary care', 'health equity', 'screening', 'patient outcomes'],
  'Renewable Energy': ['renewable energy', 'solar power', 'wind energy', 'battery storage', 'photovoltaic', 'microgrid', 'energy storage'],
  'Climate Science': ['climate change', 'climate model', 'urban heat', 'carbon emissions', 'flood risk', 'sea level', 'temperature'],
  'Materials Science': ['materials science', 'composite materials', 'nanomaterials', 'polymer', 'thin film', 'corrosion', 'coating'],
  'Education Technology': ['education technology', 'learning analytics', 'digital learning', 'classroom', 'student engagement', 'online learning'],
  Cybersecurity: ['cybersecurity', 'data privacy', 'access control', 'cryptography', 'authentication', 'network security'],
  'Social Sciences': ['social sciences', 'oral history', 'community archives', 'public policy', 'ethnography', 'social networks', 'community engagement'],
} as const;

export type Topic = keyof typeof topics;
export const topicNames = Object.keys(topics) as Topic[];

export const venues: { name: string; type: 'JOURNAL' | 'CONFERENCE'; topics: Topic[]; keywords: string[] }[] = [
  { name: 'Journal of Applied Machine Intelligence', type: 'JOURNAL', topics: ['Machine Learning and AI', 'Data Science'], keywords: ['machine learning', 'classification', 'neural network'] },
  { name: 'Symposium on Learning Systems and Vision', type: 'CONFERENCE', topics: ['Machine Learning and AI'], keywords: ['computer vision', 'deep learning', 'language model'] },
  { name: 'Review of Data Methods and Analytics', type: 'JOURNAL', topics: ['Data Science'], keywords: ['data analysis', 'statistics', 'data mining'] },
  { name: 'Conference on Practical Data Science', type: 'CONFERENCE', topics: ['Data Science', 'Education Technology'], keywords: ['forecasting', 'time series', 'data visualization'] },
  { name: 'Journal of Computational Genomics Methods', type: 'JOURNAL', topics: ['Bioinformatics', 'Data Science'], keywords: ['bioinformatics', 'genomics', 'sequence analysis'] },
  { name: 'Symposium on Biological Data Analysis', type: 'CONFERENCE', topics: ['Bioinformatics'], keywords: ['gene expression', 'proteomics', 'transcriptomics'] },
  { name: 'Journal of Community Health Practice', type: 'JOURNAL', topics: ['Public Health', 'Social Sciences'], keywords: ['public health', 'primary care', 'health equity'] },
  { name: 'Conference on Digital Health and Access', type: 'CONFERENCE', topics: ['Public Health', 'Data Science'], keywords: ['telehealth', 'screening', 'patient outcomes'] },
  { name: 'Journal of Distributed Renewable Systems', type: 'JOURNAL', topics: ['Renewable Energy'], keywords: ['solar power', 'wind energy', 'microgrid'] },
  { name: 'Renewable Energy Storage Forum', type: 'CONFERENCE', topics: ['Renewable Energy', 'Materials Science'], keywords: ['renewable energy', 'battery storage', 'energy storage'] },
  { name: 'Journal of Regional Climate and Adaptation', type: 'JOURNAL', topics: ['Climate Science', 'Social Sciences'], keywords: ['climate change', 'flood risk', 'sea level'] },
  { name: 'Symposium on Urban Heat and Climate Modeling', type: 'CONFERENCE', topics: ['Climate Science', 'Data Science'], keywords: ['urban heat', 'climate model', 'temperature'] },
  { name: 'Journal of Functional Materials Research', type: 'JOURNAL', topics: ['Materials Science', 'Renewable Energy'], keywords: ['materials science', 'composite materials', 'nanomaterials'] },
  { name: 'Conference on Coatings and Thin Films', type: 'CONFERENCE', topics: ['Materials Science'], keywords: ['thin film', 'corrosion', 'coating'] },
  { name: 'Journal of Digital Learning Practice', type: 'JOURNAL', topics: ['Education Technology', 'Social Sciences'], keywords: ['digital learning', 'classroom', 'student engagement'] },
  { name: 'Symposium on Learning Analytics and Technology', type: 'CONFERENCE', topics: ['Education Technology', 'Data Science'], keywords: ['learning analytics', 'education technology', 'online learning'] },
  { name: 'Journal of Applied Privacy and Security', type: 'JOURNAL', topics: ['Cybersecurity'], keywords: ['data privacy', 'access control', 'authentication'] },
  { name: 'Conference on Secure Information Systems', type: 'CONFERENCE', topics: ['Cybersecurity', 'Machine Learning and AI'], keywords: ['network security', 'cryptography', 'cybersecurity'] },
  { name: 'Journal of Community Inquiry and Policy', type: 'JOURNAL', topics: ['Social Sciences', 'Public Health'], keywords: ['social sciences', 'public policy', 'community engagement'] },
  { name: 'Forum on Oral History and Community Archives', type: 'CONFERENCE', topics: ['Social Sciences'], keywords: ['oral history', 'community archives', 'ethnography'] },
];
