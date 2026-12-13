'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import DashboardLayout from '@/components/DashboardLayout'
import api from '@/lib/api'

type MessageDoc = {
  id?: string
  _id?: string
  senderRole?: 'customer' | 'admin'
  message?: string
  createdAt?: any
}

type ThreadData = {
  customerId?: string
  customerEmail?: string
  customerPhone?: string
  customerName?: string
  adminId?: string
}

export default function ChatThreadPage() {
  const params = useParams()
  const router = useRouter()
  const threadId = params?.threadId as string

  const [messages, setMessages] = useState<MessageDoc[]>([])
  const [threadData, setThreadData] = useState<ThreadData | null>(null)
  const [text, setText] = useState('')
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const adminId = useMemo(() => {
    try {
      const raw = localStorage.getItem('adminUser')
      const parsed = raw ? JSON.parse(raw) : null
      return parsed?._id || null
    } catch {
      return null
    }
  }, [])

  useEffect(() => {
    if (!threadId) return

    // Fetch thread data to get customer name
    const fetchThreadData = async () => {
      try {
        const response = await api.get(`/chats/${threadId}`)
        if (response.data?.data?.thread) {
          setThreadData(response.data.data.thread)
        }
      } catch (error) {
        console.error('Error fetching thread data:', error)
      }
    }

    fetchThreadData()

    const fetchMessages = async () => {
      try {
        const response = await api.get(`/chats/${threadId}/messages`)
        setMessages(response.data?.data?.messages || [])
        requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }))
      } catch (error) {
        console.error('Error fetching chat messages:', error)
      }
    }

    fetchMessages()
    const interval = setInterval(fetchMessages, 3000)
    return () => clearInterval(interval)
  }, [threadId])

  const send = async () => {
    const trimmed = text.trim()
    if (!trimmed) return

    setText('')

    try {
      await api.post(`/chats/admin/${threadId}/reply`, { message: trimmed })
      await api.put(`/chats/${threadId}/seen`)
    } catch (e: any) {
      console.error('Admin reply error:', e?.response?.data || e?.message || e)
      setText(trimmed)
    }
  }

  return (
    <DashboardLayout>
      <div className="mb-6">
        <button
          onClick={() => router.push('/dashboard/chats')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-4 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Chats
        </button>
        <h1 className="text-3xl font-bold text-gray-900">Conversation</h1>
        <p className="text-gray-600 mt-2">
          {threadData?.customerName
            ? `Customer: ${threadData.customerName}${threadData.customerEmail ? ` • ${threadData.customerEmail}` : ''}${threadData.customerPhone ? ` • ${threadData.customerPhone}` : ''}`
            : `Thread: ${threadId}`}
        </p>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden flex flex-col" style={{ height: '70vh' }}>
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {messages.map((m: any) => {
            const mine = m.senderRole === 'admin'
            return (
              <div key={m.id || m._id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-2 text-sm ${
                    mine ? 'bg-primary text-white' : 'bg-gray-100 text-gray-900'
                  }`}
                >
                  {m.message}
                </div>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-gray-200 p-4 flex gap-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a reply..."
            className="flex-1 px-4 py-3 rounded-xl bg-gray-50 border border-gray-200 outline-none"
          />
          <button
            onClick={send}
            className="px-5 py-3 rounded-xl bg-primary text-white font-medium"
          >
            Send
          </button>
        </div>
      </div>
    </DashboardLayout>
  )
}
