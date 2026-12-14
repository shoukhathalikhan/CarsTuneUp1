'use client'

import { useEffect, useMemo, useState } from 'react'
import { Calendar, User, MapPin, CheckCircle, X, Image as ImageIcon, Search } from 'lucide-react'
import api from '@/lib/api'
import DashboardLayout from '@/components/DashboardLayout'

interface Job {
  _id: string
  washNumber?: number
  customerId?: {
    name: string
    area?: string
  }
  serviceId?: {
    name: string
  }
  subscriptionId: {
    _id?: string
    userId: {
      name: string
      email?: string
      phone: string
      area?: string
    }
    serviceId: {
      name: string
    }
  }
  employeeId: {
    _id: string
    employeeId: string
    userId: {
      name: string
      email: string
    }
  }
  scheduledDate: string
  status: string
  completedAt?: string
  reassignedFrom?: string
  reassignedFromEmployee?: {
    _id: string
    employeeId: string
    userId?: {
      name: string
    }
  }
  beforePhotos?: string[]
  afterPhotos?: string[]
}

interface Employee {
  _id: string
  employeeId: string
  userId: {
    name: string
  }
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [employees, setEmployees] = useState<Employee[]>([])
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null)
  const [reassigningJobId, setReassigningJobId] = useState<string | null>(null)

  useEffect(() => {
    fetchJobs()
    fetchEmployees()
    const interval = setInterval(fetchJobs, 10000)

    const refreshOnFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchJobs()
      }
    }

    document.addEventListener('visibilitychange', refreshOnFocus)
    window.addEventListener('focus', refreshOnFocus)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', refreshOnFocus)
      window.removeEventListener('focus', refreshOnFocus)
    }
  }, [])

  const fetchJobs = async () => {
    try {
      const response = await api.get('/jobs', {
        params: { _ts: Date.now() }
      })
      setJobs(response.data.data.jobs || [])
    } catch (error) {
      console.error('Error fetching jobs:', error)
      alert('Failed to fetch jobs')
    } finally {
      setLoading(false)
    }
  }

  const fetchEmployees = async () => {
    try {
      const response = await api.get('/employees')
      setEmployees(response.data.data.employees || [])
    } catch (error) {
      console.error('Error fetching employees:', error)
    }
  }

  const handleReassign = async (jobId: string, employeeId: string) => {
    if (!employeeId || !window.confirm('Reassign this wash to the selected employee?')) return

    setReassigningJobId(jobId)
    try {
      await api.put(`/jobs/${jobId}/reassign`, { employeeId })
      await fetchJobs()
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to reassign job')
    } finally {
      setReassigningJobId(null)
    }
  }

  const getJobStatus = (job: Job) => {
    if (job.status === 'reassigned') return 'reassigned'
    if (job.reassignedFrom || job.reassignedFromEmployee) return 'reassigned'
    return job.status
  }

  const filteredJobs = jobs.filter(job => {
    if (filter === 'all') return true
    return getJobStatus(job) === filter
  })

  const planGroups = useMemo(() => {
    const groups = new Map<string, Job[]>()

    filteredJobs.forEach((job) => {
      const subscriptionId =
        typeof job.subscriptionId === 'string'
          ? job.subscriptionId
          : job.subscriptionId?._id || job._id
      const existing = groups.get(subscriptionId) || []
      const scheduledDay = new Date(job.scheduledDate).toISOString().slice(0, 10)
      const currentWashKey = job.washNumber
        ? `wash-${job.washNumber}`
        : `date-${scheduledDay}`
      let existingWashIndex = existing.findIndex((item) =>
        item.washNumber
          ? `wash-${item.washNumber}` === currentWashKey
          : `date-${new Date(item.scheduledDate).toISOString().slice(0, 10)}` === currentWashKey
      )

      if (existingWashIndex === -1 && !job.washNumber) {
        existingWashIndex = existing.findIndex((item) =>
          item.status === 'cancelled' &&
          new Date(item.scheduledDate).toISOString().slice(0, 10) === scheduledDay
        )
      }

      if (existingWashIndex === -1) {
        existing.push(job)
      } else if (existing[existingWashIndex].status === 'cancelled' && job.status !== 'cancelled') {
        existing[existingWashIndex] = {
          ...job,
          washNumber: job.washNumber || existing[existingWashIndex].washNumber
        }
      }

      groups.set(subscriptionId, existing)
    })

    return Array.from(groups.entries()).map(([subscriptionId, planJobs]) => ({
      subscriptionId,
      jobs: planJobs.sort(
        (a, b) =>
          (a.washNumber || 0) - (b.washNumber || 0) ||
          new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime()
      ),
      serviceName:
        planJobs[0]?.subscriptionId?.serviceId?.name ||
        planJobs[0]?.serviceId?.name ||
        'Service',
      customerName:
        planJobs[0]?.subscriptionId?.userId?.name ||
        planJobs[0]?.customerId?.name ||
        'Customer',
      customerEmail:
        planJobs[0]?.subscriptionId?.userId?.email ||
        '',
      customerPhone:
        planJobs[0]?.subscriptionId?.userId?.phone ||
        '',
      startDate: planJobs[0]?.scheduledDate,
      endDate: planJobs[planJobs.length - 1]?.scheduledDate,
      nextWashDate:
        planJobs.find((job) => job.status === 'scheduled')?.scheduledDate || null
    }))
  }, [filteredJobs])

  const visiblePlanGroups = planGroups.filter((plan) => {
    if (!searchTerm.trim()) return true

    const term = searchTerm.trim().toLowerCase()
    const employeeNames = plan.jobs
      .map((job) => job.employeeId?.userId?.name || '')
      .join(' ')
      .toLowerCase()

    return [
      plan.serviceName,
      plan.customerName,
      plan.customerEmail,
      plan.customerPhone,
      employeeNames,
    ].some((value) => value.toLowerCase().includes(term))
  })

  useEffect(() => {
    if (selectedPlanId && !visiblePlanGroups.some((plan) => plan.subscriptionId === selectedPlanId)) {
      setSelectedPlanId(null)
    }
  }, [searchTerm, selectedPlanId, visiblePlanGroups])

  const selectedPlan = visiblePlanGroups.find((plan) => plan.subscriptionId === selectedPlanId)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'in-progress':
        return 'bg-blue-100 text-blue-800'
      case 'scheduled':
        return 'bg-yellow-100 text-yellow-800'
      case 'reassigned':
        return 'bg-purple-100 text-purple-800'
      case 'cancelled':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Jobs</h1>
        <p className="text-gray-600 mt-2">Manage all service jobs</p>
      </div>

      <div className="mb-6">
        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by customer, email, phone, service or employee..."
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="mb-6 flex space-x-2 border-b border-gray-200">
        {['all', 'scheduled', 'reassigned', 'in-progress', 'completed', 'cancelled'].map((status) => (
          <button
            key={status}
            onClick={() => setFilter(status)}
            className={`px-4 py-2 font-medium capitalize transition ${
              filter === status
                ? 'text-primary border-b-2 border-primary'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {status} ({jobs.filter(j => status === 'all' || getJobStatus(j) === status).length})
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4">
        {visiblePlanGroups.map((plan) => (
          <button
            key={plan.subscriptionId}
            onClick={() => setSelectedPlanId(plan.subscriptionId)}
            className="w-full bg-white rounded-lg shadow-md p-6 text-left hover:shadow-lg transition"
          >
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center space-x-3 mb-2">
                  <h3 className="text-xl font-bold text-gray-900">{plan.serviceName}</h3>
                  <span className="px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                    active
                  </span>
                </div>
                <div className="flex items-center space-x-2 text-gray-600">
                  <User className="w-4 h-4" />
                  <span className="text-sm">{plan.customerName}</span>
                  {plan.customerEmail && (
                    <>
                      <span className="text-gray-400">•</span>
                      <span className="text-sm">{plan.customerEmail}</span>
                    </>
                  )}
                  {plan.customerPhone && (
                    <>
                      <span className="text-gray-400">•</span>
                      <span className="text-sm">{plan.customerPhone}</span>
                    </>
                  )}
                </div>
              </div>
              <span className="text-sm font-medium text-primary">
                {plan.jobs.length} wash{plan.jobs.length === 1 ? '' : 'es'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
              <div className="flex items-center space-x-3 p-3 bg-blue-50 rounded-lg">
                <Calendar className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-xs text-gray-600">Start Date</p>
                  <p className="text-sm font-medium text-gray-900">
                    {plan.startDate ? formatDate(plan.startDate) : 'Not set'}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-purple-50 rounded-lg">
                <Calendar className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="text-xs text-gray-600">End Date</p>
                  <p className="text-sm font-medium text-gray-900">
                    {plan.endDate ? formatDate(plan.endDate) : 'Not set'}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-3 p-3 bg-green-50 rounded-lg">
                <Calendar className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-xs text-gray-600">Next Wash</p>
                  <p className="text-sm font-medium text-gray-900">
                    {plan.nextWashDate ? formatDate(plan.nextWashDate) : 'Not scheduled'}
                  </p>
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {visiblePlanGroups.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">
            {searchTerm ? 'No jobs match your search.' : 'No jobs found for this filter.'}
          </p>
        </div>
      )}

      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-2xl">
            <div className="sticky top-0 z-10 flex justify-between items-start p-6 bg-white border-b border-gray-200">
              <div>
                <div className="flex items-center space-x-3">
                  <h2 className="text-2xl font-bold text-gray-900">{selectedPlan.serviceName}</h2>
                  <span className="px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                    active
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-600">{selectedPlan.customerName}</p>
              </div>
              <button
                onClick={() => setSelectedPlanId(null)}
                className="p-2 rounded-lg hover:bg-gray-100"
                aria-label="Close"
              >
                <X className="w-6 h-6 text-gray-600" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {selectedPlan.jobs.map((job, index) => (
                <div key={job._id} className="border border-gray-200 rounded-lg p-5">
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">
                        Wash {job.washNumber || index + 1}
                      </h3>
                      <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-600">
                        <span className="flex items-center">
                          <Calendar className="w-4 h-4 mr-2" />
                          {formatDate(job.scheduledDate)}
                        </span>
                        <span className="flex items-center">
                          <CheckCircle className="w-4 h-4 mr-2" />
                          {job.employeeId?.userId?.name || 'Unassigned'}
                        </span>
                        {job.reassignedFromEmployee && (
                          <span className="text-purple-700 font-medium">
                            Reassigned from {job.reassignedFromEmployee.userId?.name || job.reassignedFromEmployee.employeeId}
                            {' to '}
                            {job.employeeId?.userId?.name || 'Unassigned'}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={`px-3 py-1 text-xs font-medium rounded-full ${getStatusColor(getJobStatus(job))}`}>
                      {getJobStatus(job)}
                    </span>
                  </div>

                  {(getJobStatus(job) === 'scheduled' || getJobStatus(job) === 'reassigned') && (
                    <div className="mt-4">
                      <select
                        defaultValue=""
                        onChange={(e) => handleReassign(job._id, e.target.value)}
                        disabled={reassigningJobId === job._id}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      >
                        <option value="">Reassign employee...</option>
                        {employees
                          .filter((employee) => employee._id !== job.employeeId?._id)
                          .map((employee) => (
                            <option key={employee._id} value={employee._id}>
                              {employee.userId?.name || employee.employeeId}
                            </option>
                          ))}
                      </select>
                    </div>
                  )}

                  {(job.beforePhotos?.length || job.afterPhotos?.length) ? (
                    <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm font-medium text-gray-700 mb-2">Before photos</p>
                        <div className="grid grid-cols-2 gap-2">
                          {(job.beforePhotos || []).map((photo, photoIndex) => (
                            <a key={`${job._id}-before-${photoIndex}`} href={photo} target="_blank" rel="noreferrer">
                              <img src={photo} alt={`Before ${photoIndex + 1}`} className="w-full h-28 object-cover rounded-lg" />
                            </a>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700 mb-2">After photos</p>
                        <div className="grid grid-cols-2 gap-2">
                          {(job.afterPhotos || []).map((photo, photoIndex) => (
                            <a key={`${job._id}-after-${photoIndex}`} href={photo} target="_blank" rel="noreferrer">
                              <img src={photo} alt={`After ${photoIndex + 1}`} className="w-full h-28 object-cover rounded-lg" />
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-5 flex items-center text-sm text-gray-500">
                      <ImageIcon className="w-4 h-4 mr-2" />
                      Photos available after job completion
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
