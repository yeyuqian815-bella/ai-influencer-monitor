import { useState, useEffect } from 'react'
import { ContentCard } from './FeedPage'

function ViralPage() {
  const [content, setContent] = useState([])
  const [loading, setLoading] = useState(true)

  const fetchViralContent = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/content?is_viral=1')
      const data = await res.json()
      setContent(data.content || [])
    } catch (err) {
      console.error('Error fetching viral content:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchViralContent()
  }, [])

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            爆款发现 (Viral Discovery)
            <span className="ml-3 px-3 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold">
              今日爆款
            </span>
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            仅展示播放量超过该达人近 30 条内容均值 2 倍的优质爆款。
          </p>
        </div>
        
        <button 
          onClick={fetchViralContent}
          className="bg-white border border-gray-300 rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
        >
          刷新内容
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : content.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-xl border border-gray-200">
          <p className="text-gray-500">暂无爆款内容，请先尝试抓取</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {content.map((item, idx) => (
            <ContentCard key={`viral-${item.platform}-${item.id}-${idx}`} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

export default ViralPage
