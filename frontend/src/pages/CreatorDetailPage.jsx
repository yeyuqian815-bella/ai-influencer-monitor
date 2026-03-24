import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { ContentCard } from './FeedPage'
import { Play, X, TrendingUp, Info } from 'lucide-react'
import dayjs from 'dayjs'

function CreatorDetailPage() {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/creators/${id}/details`)
      .then(res => res.json())
      .then(d => {
        setData(d)
        setLoading(false)
      })
      .catch(err => console.error('Error fetching creator detail:', err))
  }, [id])

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  )

  const { creator, followers, content } = data

  // Prepare chart data
  const chartData = followers.reduce((acc, curr) => {
    const date = curr.snapshot_date
    const existing = acc.find(item => item.date === date)
    if (existing) {
      existing[curr.platform] = curr.follower_count
    } else {
      acc.push({ date, [curr.platform]: curr.follower_count })
    }
    return acc
  }, [])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <div className="flex items-center space-x-3 mb-2">
            <h1 className="text-3xl font-bold text-gray-900">{creator.name}</h1>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              creator.crawl_status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
            }`}>
              {creator.crawl_status}
            </span>
          </div>
          <div className="flex items-center space-x-4 text-sm text-gray-500">
            {creator.youtube_channel_id && (
              <span className="flex items-center"><Play size={14} className="mr-1 text-red-500" /> YT: {creator.youtube_channel_id}</span>
            )}
            {creator.x_username && (
              <span className="flex items-center"><X size={14} className="mr-1 text-blue-400" /> X: @{creator.x_username}</span>
            )}
          </div>
        </div>
        <Link 
          to="/creators" 
          className="bg-white border border-gray-300 rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          返回列表
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Followers Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <TrendingUp size={20} className="mr-2 text-blue-600" /> 粉丝增长趋势 (Follower Growth)
          </h2>
          <div className="h-[300px] w-full">
            {chartData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-gray-400">
                <Info size={40} className="mb-2 opacity-20" />
                <p>暂无粉丝增长数据，请先尝试抓取内容</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{fontSize: 12}} stroke="#9ca3af" />
                  <YAxis tick={{fontSize: 12}} stroke="#9ca3af" tickFormatter={(val) => val >= 1000 ? (val/1000).toFixed(1) + 'k' : val} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                    itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                  />
                  <Legend iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
                  <Line type="monotone" dataKey="youtube" name="YouTube 订阅" stroke="#ef4444" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#fff'}} activeDot={{ r: 6 }} connectNulls />
                  <Line type="monotone" dataKey="x" name="X 粉丝" stroke="#60a5fa" strokeWidth={3} dot={{r: 4, strokeWidth: 2, fill: '#fff'}} activeDot={{ r: 6 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Creator Info Sidebar */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6">达人标签 (Tags)</h2>
          <div className="flex flex-wrap gap-2 mb-8">
            {creator.tags?.split(',').map(tag => (
              <span key={tag} className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-medium">
                #{tag.trim()}
              </span>
            ))}
          </div>
          
          <h2 className="text-xl font-bold text-gray-900 mb-6">抓取概览</h2>
          <div className="space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">最近发布内容</span>
              <span className="text-gray-900 font-medium">{content.length} 条</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">爆款内容数</span>
              <span className="text-orange-600 font-bold">{content.filter(c => c.is_viral === 1).length} 条</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">最后同步时间</span>
              <span className="text-gray-900 font-medium">
                {creator.created_at ? dayjs(creator.created_at).format('YYYY/MM/DD') : '未知'}
              </span>
            </div>
          </div>
        </div>

        {/* Recent Content List */}
        <div className="lg:col-span-3">
          <h2 className="text-xl font-bold text-gray-900 mb-6">近期发布 (Recent Content)</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {content.map((item, idx) => (
              <ContentCard key={`${item.platform}-${item.id}-${idx}`} item={{...item, creator_name: creator.name}} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default CreatorDetailPage
