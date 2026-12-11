import { useParams } from 'react-router-dom';
import { PageHeading } from '../../components/research/PageHeading';
import { RequestState } from '../../components/research/RequestState';
import { Avatar, Badge, Card } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import { useRequest } from '../../hooks/useRequest';
import { roleLabels } from '../../routes/navigation';
import { ProfileForm } from '../../components/users/ProfileForm';
import { ProfileDetails } from '../../components/users/ProfileDetails';
import { ProfilePublications } from '../../components/users/ProfilePublications';
import styles from '../../components/ui/RequestState.module.css';

export function ProfilePage() {
  const { id } = useParams();
  const { user } = useAuth();
  const request = useRequest(`/users/${encodeURIComponent(id ?? user.id)}`);
  const profile = request.result?.data;
  const own = (profile?.id ?? id ?? user.id) === user.id;
  return (
    <div className={styles.page}>
      <PageHeading title={own ? 'My profile' : 'Profile'} />
      <RequestState request={request} missing="Profile unavailable">
        {profile && <>
          <Card className={styles.person}>
            <Avatar size="lg" name={`${profile.firstName} ${profile.lastName}`} />
            <div>
              <strong>{profile.firstName} {profile.lastName}</strong>
              <p className={styles.muted}>{profile.email}</p>
              <Badge tone="primary">{roleLabels[profile.role]}</Badge>
            </div>
          </Card>
          {own ? <ProfileForm key={profile.id} profile={profile} /> : <ProfileDetails profile={profile} />}
          <ProfilePublications publications={profile.publications} stats={profile.stats} />
        </>}
      </RequestState>
    </div>
  );
}
