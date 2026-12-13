import { Distribution } from './Distribution';
import { CountChart } from './CountChart';
import { FundingChart } from './FundingChart';
import styles from './analytics.module.css';

export default function DashboardCharts({ data, reviewer }) {
  return (
    <section className={styles.charts} aria-label="Research charts">
      <Distribution title={reviewer ? 'Assigned proposals by status' : 'Proposals by status'} units="Proposal count" rows={data.proposalsByStatus} />
      <CountChart title="Monthly submissions" units="Proposals per month · Last 12 months" rows={data.proposalsPerMonth} monthly />
      {reviewer ? <Distribution title="Review progress" units="Your assigned reviews" rows={data.reviewsByStatus} /> : (
        <>
          <FundingChart funding={data.fundingByProject} />
          <CountChart title="Publications by year" units="Publication count per year" rows={data.publicationsPerYear} />
          <Distribution title="Publications by topic" units="Publication count" rows={data.publicationsByTopic} format={(value) => value} />
          <Distribution title="Tasks by status" units="Task count" rows={data.tasksByStatus} />
        </>
      )}
    </section>
  );
}
