import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { RefreshCw } from 'lucide-react'

function CreatorsPage() {
  const [creators, setCreators] = useState([])
  const [formData, setFormData] = useState({
    name: '',
    youtube_channel_id: '',
    x_username: '',
    tags: ''
  })
  const [loading, setLoading] = useState(false)
  const [isScrapingAll, setIsScrapingAll] = useState(false)
  const [scrapeAllResult, setScrapeAllResult] = useState(null)
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)
  const [editingCreator, setEditingCreator] = useState(null)
  const [editFormData, setEditFormData] = useState({
    name: '',
    youtube_channel_id: '',
    x_username: '',
    tags: ''
  })
  const [editLoading, setEditLoading] = useState(false)
  const [editError, setEditError] = useState('')

  const fetchCreators = async () => {
    try {
      const res = await fetch('/api/creators')
      const data = await res.json()
      setCreators(data.creators || [])
    } catch (err) {
      console.error('Error fetching creators:', err)
    }
  }

  useEffect(() => {
    fetchCreators()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/creators', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        setFormData({
          name: '',
          youtube_channel_id: '',
          x_username: '',
          tags: ''
        })
        fetchCreators()
      }
    } catch (err) {
      console.error('Error adding creator:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this creator?')) return
    try {
      const res = await fetch(`/api/creators/${id}`, { method: 'DELETE' })
      if (res.ok) {
        fetchCreators()
      }
    } catch (err) {
      console.error('Error deleting creator:', err)
    }
  }

  const handleScrape = async (id) => {
    try {
      setCreators(creators.map(c => c.id === id ? { ...c, crawl_status: 'running' } : c))
      const res = await fetch(`/api/creators/${id}/scrape`, { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        fetchCreators()
      } else {
        alert(data.error || '抓取失败')
        fetchCreators()
      }
    } catch (err) {
      console.error('Error scraping creator:', err)
      fetchCreators()
    }
  }

  const handleScrapeAll = async () => {
    setIsScrapingAll(true)
    setScrapeAllResult(null)
    try {
      const res = await fetch('/api/scrape/all', { method: 'POST' })
      const data = await res.json()
      if (data.success) {
        if (data.failCount > 0) {
          setScrapeAllResult({ failCount: data.failCount })
        }
        fetchCreators()
      } else {
        alert(data.error || '全量抓取失败')
      }
    } catch (err) {
      console.error('Error scraping all:', err)
      alert('网络错误，请稍后重试')
    } finally {
      setIsScrapingAll(false)
    }
  }

  const handleEditClick = (creator) => {
    setEditingCreator(creator)
    setEditFormData({
      name: creator.name || '',
      youtube_channel_id: creator.youtube_channel_id || '',
      x_username: creator.x_username || '',
      tags: creator.tags || ''
    })
    setEditError('')
    setIsEditModalOpen(true)
  }

  const handleEditSave = async (e) => {
    e.preventDefault()
    setEditLoading(true)
    setEditError('')
    try {
      const res = await fetch(`/api/creators/${editingCreator.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editFormData),
      })
      const data = await res.json()
      if (res.ok) {
        setIsEditModalOpen(false)
        fetchCreators()
      } else {
        setEditError(data.error || '保存失败')
      }
    } catch (err) {
      setEditError('网络错误，请稍后重试')
    } finally {
      setEditLoading(false)
    }
  }

  const getStatusBadge = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      running: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800'
    }
    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors[status] || 'bg-gray-100'}`}>
        {status}
      </span>
    )
  }

  return (
    <div className="max-w-full mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800 ml-2">达人管理 (Creators)</h1>
        <div className="flex items-center space-x-4">
          {scrapeAllResult && (
            <span className="text-sm text-red-600 bg-red-50 px-3 py-1 rounded-full border border-red-100 animate-pulse">
              {scrapeAllResult.failCount} 个达人抓取失败
            </span>
          )}
          <button
            onClick={handleScrapeAll}
            disabled={isScrapingAll}
            className={`flex items-center px-4 py-2 rounded-md font-medium transition-all shadow-sm ${
              isScrapingAll 
              ? 'bg-blue-400 cursor-not-allowed text-white' 
              : 'bg-blue-600 hover:bg-blue-700 text-white active:transform active:scale-95'
            }`}
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isScrapingAll ? 'animate-spin' : ''}`} />
            {isScrapingAll ? '抓取中...' : '全量抓取'}
          </button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Section */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 h-fit">
          <h2 className="text-xl font-semibold mb-4">新增达人</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">姓名 *</label>
              <input
                type="text"
                required
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.name}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">YouTube Channel ID</label>
              <input
                type="text"
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.youtube_channel_id}
                onChange={(e) => setFormData({...formData, youtube_channel_id: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">X (Twitter) Username</label>
              <input
                type="text"
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.x_username}
                onChange={(e) => setFormData({...formData, x_username: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">标签 (逗号分隔)</label>
              <input
                type="text"
                placeholder="tech, vlog, tutorial"
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                value={formData.tags}
                onChange={(e) => setFormData({...formData, tags: e.target.value})}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:bg-blue-300"
            >
              {loading ? '正在提交...' : '添加达人'}
            </button>
          </form>
        </div>

        {/* List Section */}
        <div className="lg:col-span-2 w-full">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">达人</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">平台</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">标签</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">抓取状态</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider" style={{ minWidth: '160px' }}>操作</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {creators.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-4 text-center text-gray-500">暂无数据</td>
                  </tr>
                ) : (
                  creators.map((creator) => (
                    <tr key={creator.id}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link to={`/creator/${creator.id}`} className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline">
                          {creator.name}
                        </Link>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-xs text-gray-500">
                          {creator.youtube_channel_id && <div>YT: {creator.youtube_channel_id}</div>}
                          {creator.x_username && <div>X: {creator.x_username}</div>}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {creator.tags?.split(',').map(tag => (
                            <span key={tag} className="inline-block bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-[10px]">
                              {tag.trim()}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(creator.crawl_status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-3" style={{ minWidth: '160px' }}>
                        <button
                          onClick={() => handleScrape(creator.id)}
                          disabled={creator.crawl_status === 'running'}
                          className={`text-blue-600 hover:text-blue-900 ${creator.crawl_status === 'running' ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          {creator.crawl_status === 'running' ? '抓取中...' : '抓取'}
                        </button>
                        <button
                          onClick={() => handleEditClick(creator)}
                          className="text-indigo-600 hover:text-indigo-900"
                        >
                          编辑
                        </button>
                        <button
                          onClick={() => handleDelete(creator.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          删除
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-[1000] overflow-y-auto">
          {/* Overlay/Backdrop */}
          <div 
            className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" 
            aria-hidden="true"
            onClick={() => setIsEditModalOpen(false)}
          ></div>

          {/* Modal Container */}
          <div className="flex items-center justify-center min-h-screen p-4 pointer-events-none">
            {/* Modal Card */}
            <div className="relative inline-block bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:max-w-lg sm:w-full pointer-events-auto z-[1001]">
              <form onSubmit={handleEditSave}>
                <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                  <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">编辑达人信息</h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">姓名 *</label>
                      <input
                        type="text"
                        required
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                        value={editFormData.name}
                        onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">YouTube Channel ID</label>
                      <input
                        type="text"
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                        value={editFormData.youtube_channel_id}
                        onChange={(e) => setEditFormData({...editFormData, youtube_channel_id: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">X (Twitter) Username</label>
                      <input
                        type="text"
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                        value={editFormData.x_username}
                        onChange={(e) => setEditFormData({...editFormData, x_username: e.target.value})}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">标签 (逗号分隔)</label>
                      <input
                        type="text"
                        className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-blue-500 focus:border-blue-500"
                        value={editFormData.tags}
                        onChange={(e) => setEditFormData({...editFormData, tags: e.target.value})}
                      />
                    </div>
                    {editError && (
                      <p className="text-sm text-red-600 bg-red-50 p-2 rounded">{editError}</p>
                    )}
                  </div>
                </div>
                <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                  <button
                    type="submit"
                    disabled={editLoading}
                    className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none sm:ml-3 sm:w-auto sm:text-sm disabled:bg-blue-300"
                  >
                    {editLoading ? '保存中...' : '保存修改'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsEditModalOpen(false)}
                    className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                  >
                    取消
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default CreatorsPage
