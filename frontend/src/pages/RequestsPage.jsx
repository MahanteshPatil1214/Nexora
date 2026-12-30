import PagePlaceholder from '../components/PagePlaceholder.jsx'

export default function RequestsPage({ mode }) {
  const title = mode === 'tasks' ? 'My Tasks' : 'Requests'
  return <PagePlaceholder title={title} description="List of requests." />
}
