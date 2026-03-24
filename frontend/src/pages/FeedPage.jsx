import { useState, useEffect, useMemo } from 'react'
import dayjs from 'dayjs'
import { ChevronDown, ChevronUp, Play, X } from 'lucide-react'

function ContentCard({ item }) {
  const isViral = item.is_viral === 1
  const date = item.published_at ? dayjs(item.published_at).format('MM/DD') : '未知时间'

  return (
    <div className={`bg-white rounded-xl shadow-sm border ${isViral ? 'border-orange-200 bg-orange-50/30' : 'border-gray-200'} overflow-hidden hover:shadow-md transition-shadow`}>
      <div className="p-4">
        <div className="flex justify-between items-start mb-3">
          <div className="flex items-center space-x-2">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${item.platform === 'youtube' ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
              {item.platform}
            </span>
            <span className="text-sm font-medium text-gray-900 truncate max-w-[120px]">@{item.creator_name}</span>
          </div>
          <span className="text-xs text-gray-500 whitespace-nowrap">{date}</span>
        </div>

        <div className="mb-4">
          <p className="text-gray-800 text-sm line-clamp-3 leading-relaxed">
            {item.content}
          </p>
        </div>

        <div className="flex items-center justify-between mt-auto">
          <div className="flex items-center space-x-4 text-xs text-gray-500">
            <span title="播放量/展示量">▶ {item.view_count?.toLocaleString() || 0}</span>
            <span title="点赞数">👍 {item.like_count?.toLocaleString() || 0}</span>
            {item.platform === 'x' && (
              <span title="转发数">🔁 {item.retweet_count?.toLocaleString() || 0}</span>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            {isViral && (
              <span className="flex items-center bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full text-[10px] font-bold">
                🔥 {item.viral_ratio?.toFixed(1)}x
              </span>
            )}
            <a 
              href={item.url} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 text-xs font-medium"
            >
              详情 ↗
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}

function CreatorGroup({ creatorName, items }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const platforms = Array.from(new Set(items.map(i => i.platform)))
  const latestDate = items[0]?.published_at

  return (
    <div className="mb-6 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
      {/* Group Header */}
      <div 
        className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50 transition-colors"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-4">
          <div className="flex -space-x-2">
            {platforms.includes('youtube') && (
              <div className="bg-red-100 p-1.5 rounded-full border-2 border-white">
                <Play size={14} className="text-red-600 fill-current" />
              </div>
            )}
            {platforms.includes('x') && (
              <div className="bg-gray-100 p-1.5 rounded-full border-2 border-white">
                <X size={14} className="text-gray-900" />
              </div>
            )}
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">@{creatorName}</h3>
            <div className="flex items-center space-x-3 text-xs text-gray-500">
              <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded font-semibold">
                {items.length} 条更新
              </span>
              <span>最后更新: {latestDate ? dayjs(latestDate).format('MM/DD') : '未知'}</span>
            </div>
          </div>
        </div>
        
        <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-all">
          {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
      </div>

      {/* Content Cards */}
      {isExpanded && (
        <div className="p-4 pt-0 bg-gray-50/50 border-t border-gray-100">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mt-4">
            {items.map((item, idx) => (
              <ContentCard key={`${item.platform}-${item.id}-${idx}`} item={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function FeedPage() {
  const [content, setContent] = useState([])
  const [creators, setCreators] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({
    platform: '',
    creator_id: '',
    date: ''
  })

  const fetchCreators = async () => {
    try {
      const res = await fetch('/api/creators')
      const data = await res.json()
      setCreators(data.creators || [])
    } catch (err) {
      console.error('Error fetching creators:', err)
    }
  }

  const fetchContent = async () => {
    setLoading(true)
    try {
      const query = new URLSearchParams(filters).toString()
      const res = await fetch(`/api/content?${query}`)
      const data = await res.json()
      setContent(data.content || [])
    } catch (err) {
      console.error('Error fetching content:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCreators()
  }, [])

  useEffect(() => {
    fetchContent()
  }, [filters])

  // Group content by creator
  const groupedContent = useMemo(() => {
    const groups = {}
    content.forEach(item => {
      const key = item.creator_name
      if (!groups[key]) groups[key] = []
      groups[key].push(item)
    })

    // Convert to array and sort by latest content in each group
    return Object.entries(groups)
      .map(([name, items]) => ({
        name,
        items: items.sort((a, b) => new Date(b.published_at) - new Date(a.published_at)),
        latestDate: Math.max(...items.map(i => new Date(i.published_at).getTime()))
      }))
      .sort((a, b) => b.latestDate - a.latestDate)
  }, [content])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <h1 className="text-3xl font-bold text-gray-900">内容动态 (Feed)</h1>
        
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <select 
            className="rounded-md border-gray-300 text-sm p-2 border focus:ring-blue-500 focus:border-blue-500"
            value={filters.platform}
            onChange={(e) => setFilters({...filters, platform: e.target.value})}
          >
            <option value="">所有平台</option>
            <option value="youtube">YouTube</option>
            <option value="x">X (Twitter)</option>
          </select>

          <select 
            className="rounded-md border-gray-300 text-sm p-2 border focus:ring-blue-500 focus:border-blue-500"
            value={filters.creator_id}
            onChange={(e) => setFilters({...filters, creator_id: e.target.value})}
          >
            <option value="">所有达人</option>
            {creators.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          <input 
            type="date" 
            className="rounded-md border-gray-300 text-sm p-2 border focus:ring-blue-500 focus:border-blue-500"
            value={filters.date}
            onChange={(e) => setFilters({...filters, date: e.target.value})}
          />
          
          {(filters.platform || filters.creator_id || filters.date) && (
            <button 
              onClick={() => setFilters({ platform: '', creator_id: '', date: '' })}
              className="text-sm text-gray-500 hover:text-gray-700 underline"
            >
              重置
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : groupedContent.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500">暂无符合条件的内容</p>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedContent.map((group) => (
            <CreatorGroup key={group.name} creatorName={group.name} items={group.items} />
          ))}
        </div>
      )}
    </div>
  )
}

export { ContentCard }
export default FeedPage
