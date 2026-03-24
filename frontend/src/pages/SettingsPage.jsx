import { useState, useEffect } from 'react'

function SettingsPage() {
  const [settings, setSettings] = useState({
    scrape_creators_api_key: '',
    feishu_webhook_url: ''
  })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState({ text: '', type: '' })

  useEffect(() => {
    const keys = ['scrape_creators_api_key', 'feishu_webhook_url']
    Promise.all(keys.map(key => 
      fetch(`/api/settings/${key}`).then(res => res.json())
    )).then(results => {
      const newSettings = {}
      results.forEach((data, index) => {
        if (data.value) newSettings[keys[index]] = data.value
      })
      setSettings(prev => ({ ...prev, ...newSettings }))
    }).catch(err => console.error('Error fetching settings:', err))
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage({ text: '', type: '' })
    
    try {
      const savePromises = Object.entries(settings).map(([key, value]) => 
        fetch('/api/settings', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ key, value }),
        })
      )
      
      const results = await Promise.all(savePromises)
      
      if (results.every(res => res.ok)) {
        setMessage({ text: '设置保存成功！', type: 'success' })
      } else {
        setMessage({ text: '部分设置保存失败，请重试。', type: 'error' })
      }
    } catch (err) {
      setMessage({ text: '网络错误，请稍后重试。', type: 'error' })
    } finally {
      setSaving(false)
    }
  }

  const handleTestFeishu = async () => {
    setMessage({ text: '正在发送测试通知...', type: 'success' })
    try {
      const res = await fetch('/api/test-feishu', { method: 'POST' })
      if (res.ok) {
        setMessage({ text: '测试通知已发送，请检查飞书群。', type: 'success' })
      } else {
        const data = await res.json()
        setMessage({ text: `发送失败: ${data.error || '未知错误'}`, type: 'error' })
      }
    } catch (err) {
      setMessage({ text: '网络错误，请稍后重试。', type: 'error' })
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8 text-gray-800">设置 (Settings)</h1>
      
      <div className="bg-white p-8 rounded-lg shadow-sm border border-gray-200">
        <form onSubmit={handleSave} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              ScrapeCreators API Key
            </label>
            <input
              type="password"
              className="block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-blue-500 focus:border-blue-500"
              placeholder="输入你的 API Key"
              value={settings.scrape_creators_api_key}
              onChange={(e) => setSettings({...settings, scrape_creators_api_key: e.target.value})}
            />
            <p className="mt-2 text-xs text-gray-500">
              用于抓取 YouTube 和 X 的数据。你可以在 ScrapeCreators 官网获取。
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              飞书 Webhook URL
            </label>
            <input
              type="text"
              className="block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-blue-500 focus:border-blue-500"
              placeholder="https://open.feishu.cn/open-apis/bot/v2/hook/..."
              value={settings.feishu_webhook_url}
              onChange={(e) => setSettings({...settings, feishu_webhook_url: e.target.value})}
            />
            <p className="mt-2 text-xs text-gray-500">
              用于推送每日抓取日报到飞书群。
            </p>
          </div>

          {message.text && (
            <div className={`p-3 rounded-md text-sm ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
              {message.text}
            </div>
          )}

          <div className="flex space-x-4 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 transition-colors disabled:bg-blue-300 font-medium"
            >
              {saving ? '正在保存...' : '保存设置'}
            </button>
            <button
              type="button"
              onClick={handleTestFeishu}
              className="flex-1 bg-gray-100 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-200 transition-colors font-medium border border-gray-300"
            >
              测试飞书通知
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default SettingsPage
