import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Users, FileText, Zap, Clock } from 'lucide-react'
import dayjs from 'dayjs'

function StatCard({ title, value, icon: Icon, color }) {
  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon size={24} className="text-white" />
        </div>
      </div>
    </div>
  )
}

function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/stats')
      .then(res => res.json())
      .then(data => {
        setStats(data)
        setLoading(false)
      })
      .catch(err => console.error('Error fetching stats:', err))
  }, [])

  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">数据看板 (Dashboard)</h1>
      
      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        <StatCard 
          title="监控达人" 
          value={stats.general.total_creators} 
          icon={Users} 
          color="bg-blue-500" 
        />
        <StatCard 
          title="内容总量" 
          value={stats.general.total_content} 
          icon={FileText} 
          color="bg-green-500" 
        />
        <StatCard 
          title="爆款总数" 
          value={stats.general.total_viral} 
          icon={Zap} 
          color="bg-orange-500" 
        />
        <StatCard 
          title="抓取日志" 
          value={stats.general.total_fetches} 
          icon={Clock} 
          color="bg-purple-500" 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Viral Content */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6">最新爆款 (Recent Viral)</h2>
          <div className="space-y-4">
            {stats.recentViral.length === 0 ? (
              <p className="text-gray-500 text-center py-4">暂无爆款内容</p>
            ) : (
              stats.recentViral.map((item, idx) => (
                <div key={idx} className="flex items-start space-x-4 p-3 rounded-lg hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0">
                  <div className={`mt-1 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white ${item.platform === 'youtube' ? 'bg-red-500' : 'bg-blue-400'}`}>
                    {item.platform === 'youtube' ? 'YT' : 'X'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      @{item.creator_name}
                    </p>
                    <p className="text-xs text-gray-500 truncate mb-1">{item.content}</p>
                    <div className="flex items-center space-x-2">
                      <span className="text-[10px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-full font-bold">
                        🔥 {item.viral_ratio.toFixed(1)}x
                      </span>
                      <span className="text-[10px] text-gray-400">
                        {item.published_at ? dayjs(item.published_at).format('MM/DD') : '未知时间'}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <Link to="/viral" className="block text-center mt-6 text-sm font-medium text-blue-600 hover:text-blue-800">
            查看更多爆款 ↗
          </Link>
        </div>

        {/* Platform Distribution */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <h2 className="text-xl font-bold text-gray-900 mb-6">内容分布 (Distribution)</h2>
          <div className="flex flex-col h-full justify-center">
            {stats.platforms.map(p => (
              <div key={p.platform} className="mb-6">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700 capitalize">{p.platform}</span>
                  <span className="text-sm font-bold text-gray-900">{p.count} 条</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5">
                  <div 
                    className={`h-2.5 rounded-full ${p.platform === 'youtube' ? 'bg-red-500' : 'bg-blue-400'}`} 
                    style={{ width: `${(p.count / stats.general.total_content) * 100}%` }}
                  ></div>
                </div>
              </div>
            ))}
            <div className="mt-4 p-4 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-700 leading-relaxed">
                提示：全量抓取定时任务设置在每天 08:00 运行。爆款判定标准为内容播放量超过该达人近 30 条内容的平均值 2 倍。
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DashboardPage
