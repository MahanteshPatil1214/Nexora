import api from './client.js'

export async function getReportSummary() {
  const { data } = await api.get('/reports/summary')
  return data
}

export async function getWorkloadReport() {
  const { data } = await api.get('/reports/workload')
  return data
}

export async function getRecurringReport(minCount = 2) {
  const { data } = await api.get('/reports/recurring', { params: { minCount } })
  return data
}
