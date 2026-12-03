import { Link } from 'react-router';
import { Button } from '@/components/atoms';
import { EmptyState } from '@/components/molecules';
import { Navbar } from '@/components/organisms';
import { MainLayout } from '@/components/templates';
import { useHealth } from '@/hooks/useHealth';

export function NotFoundPage() {
  const healthQuery = useHealth();

  return (
    <MainLayout
      header={
        <Navbar
          health={healthQuery.data}
          isHealthLoading={healthQuery.isLoading}
          isHealthError={healthQuery.isError}
        />
      }
    >
      <EmptyState
        title="404 — Page Not Found"
        description="The route you requested does not exist."
        action={
          <Link to="/">
            <Button variant="primary" size="sm">
              Back to Home
            </Button>
          </Link>
        }
      />
    </MainLayout>
  );
}
