const express = require('express');
const cors = require('cors');
const db = require('./db');
const axios = require('axios');
const cron = require('node-cron');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Sample endpoints
app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ users: rows });
  });
});

app.post('/api/users', (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) {
    res.status(400).json({ error: 'Name and email are required' });
    return;
  }

  const sql = 'INSERT INTO users (name, email) VALUES (?, ?)';
  const params = [name, email];
  db.run(sql, params, function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.status(201).json({
      id: this.lastID,
      name,
      email
    });
  });
});

// Creators endpoints
app.get('/api/creators', (req, res) => {
  db.all('SELECT * FROM creators ORDER BY created_at DESC', [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ creators: rows });
  });
});

app.post('/api/creators', (req, res) => {
  const { name, youtube_channel_id, x_username, tags } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Name is required' });
    return;
  }

  const sql = 'INSERT INTO creators (name, youtube_channel_id, x_username, tags) VALUES (?, ?, ?, ?)';
  const params = [name, youtube_channel_id || null, x_username || null, tags || null];
  db.run(sql, params, function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.status(201).json({
      id: this.lastID,
      name,
      youtube_channel_id,
      x_username,
      tags,
      crawl_status: 'pending'
    });
  });
});

app.delete('/api/creators/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM creators WHERE id = ?', id, function(err) {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Deleted successfully', changes: this.changes });
  });
});

app.put('/api/creators/:id', (req, res) => {
  const { id } = req.params;
  const { name, youtube_channel_id, x_username, tags } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Name is required' });
  }

  // 1. Get current data to compare IDs
  db.get('SELECT youtube_channel_id, x_username FROM creators WHERE id = ?', [id], (err, current) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!current) return res.status(404).json({ error: 'Creator not found' });

    // 2. If IDs changed, delete historical data
    if (youtube_channel_id !== current.youtube_channel_id) {
      db.run('DELETE FROM videos WHERE creator_id = ?', [id]);
      db.run("DELETE FROM follower_snapshots WHERE creator_id = ? AND platform = 'youtube'", [id]);
    }
    if (x_username !== current.x_username) {
      db.run('DELETE FROM tweets WHERE creator_id = ?', [id]);
      db.run("DELETE FROM follower_snapshots WHERE creator_id = ? AND platform = 'x'", [id]);
    }

    // 3. Update the creator record
    const sql = 'UPDATE creators SET name = ?, youtube_channel_id = ?, x_username = ?, tags = ? WHERE id = ?';
    const params = [name, youtube_channel_id || null, x_username || null, tags || null, id];
    
    db.run(sql, params, function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Updated successfully', id, name });
    });
  });
});

// Settings endpoints
app.get('/api/settings/:key', (req, res) => {
  const { key } = req.params;
  db.get('SELECT value FROM settings WHERE key = ?', [key], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ value: row ? row.value : null });
  });
});

app.post('/api/settings', (req, res) => {
  const { key, value } = req.body;
  if (!key) {
    res.status(400).json({ error: 'Key is required' });
    return;
  }
  db.run('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)', [key, value], (err) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ message: 'Setting saved' });
  });
});

app.post('/api/test-feishu', async (req, res) => {
  try {
    await sendFeishuNotification();
    res.json({ success: true, message: 'Test notification triggered' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Scrape helper functions
async function getApiKey() {
  return new Promise((resolve, reject) => {
    db.get("SELECT value FROM settings WHERE key = 'scrape_creators_api_key'", (err, row) => {
      if (err) reject(err);
      else resolve(row ? row.value : null);
    });
  });
}

// Viral calculation helper
async function updateViralStatus(creatorId, type) {
  const table = type === 'youtube' ? 'videos' : 'tweets';
  
  return new Promise((resolve, reject) => {
    // Get all content for this creator to calculate averages
    db.all(`SELECT id, view_count FROM ${table} WHERE creator_id = ? ORDER BY published_at DESC LIMIT 30`, [creatorId], (err, rows) => {
      if (err) return reject(err);
      if (rows.length === 0) return resolve();

      const totalViews = rows.reduce((sum, row) => sum + (row.view_count || 0), 0);
      const avgViews = totalViews / rows.length;

      // Update each of the recent 30 items based on this new average
      const updates = rows.map(row => {
        const viralRatio = avgViews > 0 ? (row.view_count || 0) / avgViews : 0;
        const isViral = viralRatio >= 2;
        
        return new Promise((res, rej) => {
          db.run(`UPDATE ${table} SET is_viral = ?, viral_ratio = ? WHERE id = ?`, [isViral ? 1 : 0, viralRatio, row.id], (e) => {
            if (e) rej(e);
            else res();
          });
        });
      });

      Promise.all(updates).then(resolve).catch(reject);
    });
  });
}

// Reusable scrape function
async function performScrape(creator, apiKey) {
  const id = creator.id;
  db.run("UPDATE creators SET crawl_status = 'running' WHERE id = ?", [id]);

  let ytSuccess = false;
  let xSuccess = false;
  let errorMsg = '';

  try {
    // 1. YouTube
    if (creator.youtube_channel_id) {
      try {
        const ytRes = await axios.get('https://api.scrapecreators.com/v1/youtube/channel-videos', {
          params: { channelId: creator.youtube_channel_id, sort: 'latest', includeExtras: true },
          headers: { 'x-api-key': apiKey }
        });
        
        const videos = (ytRes.data.videos || []).slice(0, 10);
        
        await Promise.all(videos.map(v => new Promise((res, rej) => {
          const rawDate = v.publishedTime || v.publishedAt || v.uploadDate;
          const parsedDate = rawDate ? new Date(rawDate).toISOString() : new Date().toISOString();
          
          const views = v.viewCountInt !== undefined ? v.viewCountInt : (v.viewCount || 0);
          const likes = v.likeCountInt !== undefined ? v.likeCountInt : 0;

          db.run(`
            INSERT INTO videos (creator_id, external_id, title, published_at, view_count, like_count, url)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(external_id) DO UPDATE SET
              view_count = excluded.view_count,
              like_count = excluded.like_count,
              published_at = excluded.published_at,
              title = excluded.title
          `, [id, v.id, v.title, parsedDate, views, likes, v.url || `https://youtube.com/watch?v=${v.id}`], (err) => err ? rej(err) : res());
        })));
        
        await updateViralStatus(id, 'youtube');

        const ytProfile = await axios.get('https://api.scrapecreators.com/v1/youtube/channel', {
          params: { channelId: creator.youtube_channel_id },
          headers: { 'x-api-key': apiKey }
        });
        if (ytProfile.data.subscriberCount) {
          db.run(`
            INSERT INTO follower_snapshots (creator_id, platform, follower_count)
            VALUES (?, 'youtube', ?)
            ON CONFLICT(creator_id, platform, snapshot_date) DO UPDATE SET follower_count = excluded.follower_count
          `, [id, ytProfile.data.subscriberCount]);
        }
        ytSuccess = true;
      } catch (err) {
        errorMsg += `YouTube: ${err.message}; `;
      }
    }

    // 2. X (Twitter)
    if (creator.x_username) {
      try {
        const xProfile = await axios.get('https://api.scrapecreators.com/v1/twitter/profile', {
          params: { handle: creator.x_username },
          headers: { 'x-api-key': apiKey }
        });
        
        if (xProfile.data.legacy && xProfile.data.legacy.followers_count) {
          db.run(`
            INSERT INTO follower_snapshots (creator_id, platform, follower_count)
            VALUES (?, 'x', ?)
            ON CONFLICT(creator_id, platform, snapshot_date) DO UPDATE SET follower_count = excluded.follower_count
          `, [id, xProfile.data.legacy.followers_count]);
        }

        const xTweetsRes = await axios.get('https://api.scrapecreators.com/v1/twitter/user-tweets', {
          params: { handle: creator.x_username },
          headers: { 'x-api-key': apiKey }
        });
        
        const rawTweets = xTweetsRes.data.tweets || [];
        
        // 1. Filter and Process Tweets
        const validTweets = rawTweets.map(t => {
          const core = t.tweet_results?.result || t;
          const legacy = core.legacy || t.legacy;
          const content = legacy?.full_text || core.full_text || t.full_text || t.text || "";
          
          // Check for RT
          if (content.startsWith('RT @')) return null;
          
          // Check for empty/whitespace
          if (!content.trim()) return null;
          
          // Check for link-only (less than 10 chars after removing URLs)
          const textOnly = content.replace(/https?:\/\/\S+/g, '').trim();
          if (textOnly.length < 10) return null;

          const rawDate = legacy?.created_at || t.created_at;
          const parsedDate = rawDate ? new Date(rawDate).toISOString() : new Date().toISOString();
          const viewsObj = t.views || core.views;
          const views = viewsObj?.count ? parseInt(viewsObj.count) : (t.view_count || 0);
          const likes = legacy?.favorite_count || t.favorite_count || 0;
          const retweets = legacy?.retweet_count || t.retweet_count || 0;

          return {
            external_id: t.rest_id || t.id_str || core.rest_id,
            content,
            published_at: parsedDate,
            view_count: views,
            like_count: likes,
            retweet_count: retweets,
            url: t.url || `https://x.com/${creator.x_username}/status/${t.rest_id || t.id_str}`
          };
        })
        .filter(t => t !== null)
        .sort((a, b) => new Date(b.published_at) - new Date(a.published_at))
        .slice(0, 5); // 2. Only keep latest 5 valid tweets
        
        await Promise.all(validTweets.map(t => new Promise((res, rej) => {
          db.run(`
            INSERT INTO tweets (creator_id, external_id, text, published_at, view_count, like_count, retweet_count, url)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(external_id) DO UPDATE SET
              view_count = excluded.view_count,
              like_count = excluded.like_count,
              retweet_count = excluded.retweet_count,
              published_at = excluded.published_at,
              text = excluded.text
          `, [id, t.external_id, t.content, t.published_at, t.view_count, t.like_count, t.retweet_count, t.url], (err) => err ? rej(err) : res());
        })));
        
        await updateViralStatus(id, 'x');
        xSuccess = true;
      } catch (err) {
        errorMsg += `X: ${err.message}; `;
      }
    }

    const finalStatus = (ytSuccess || xSuccess) ? 'completed' : 'failed';
    db.run("UPDATE creators SET crawl_status = ? WHERE id = ?", [finalStatus, id]);
    return { success: ytSuccess || xSuccess, error: errorMsg };
  } catch (err) {
    db.run("UPDATE creators SET crawl_status = 'failed' WHERE id = ?", [id]);
    return { success: false, error: err.message };
  }
}

// Full scrape function for cron
async function runFullScrape() {
  const apiKey = await getApiKey();
  if (!apiKey) {
    console.error('Cron: API Key not found');
    db.run('INSERT INTO fetch_logs (success_count, fail_count, error_messages) VALUES (?, ?, ?)', [0, 0, 'API Key not found']);
    return;
  }

  return new Promise((resolve) => {
    db.all('SELECT * FROM creators', async (err, creators) => {
      if (err) {
        console.error('Cron: Error fetching creators', err);
        return resolve();
      }

      let successCount = 0;
      let failCount = 0;
      let errors = [];

      for (const creator of creators) {
        const result = await performScrape(creator, apiKey);
        if (result.success) {
          successCount++;
        } else {
          failCount++;
          errors.push(`${creator.name}: ${result.error}`);
        }
      }

      db.run('INSERT INTO fetch_logs (success_count, fail_count, error_messages) VALUES (?, ?, ?)', 
        [successCount, failCount, errors.join('\n')], 
        async (logErr) => {
          if (logErr) console.error('Error writing fetch_logs:', logErr);
          
          // Trigger Feishu notification after full scrape
          await sendFeishuNotification();
          resolve();
        }
      );
    });
  });
}

// Feishu Notification Function
async function sendFeishuNotification() {
  const webhookUrl = await new Promise((resolve) => {
    db.get("SELECT value FROM settings WHERE key = 'feishu_webhook_url'", (err, row) => {
      resolve(row ? row.value : null);
    });
  });

  if (!webhookUrl) return;

  const today = new Date().toISOString().split('T')[0];
  const dateStr = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit' });

  try {
    // 1. Get Summary Stats
    const stats = await new Promise((resolve) => {
      db.get(`
        SELECT 
          (SELECT COUNT(*) FROM creators) as total_creators,
          (SELECT COUNT(*) FROM videos WHERE date(published_at) = ?) + 
          (SELECT COUNT(*) FROM tweets WHERE date(published_at) = ?) as today_new,
          (SELECT COUNT(*) FROM videos WHERE date(published_at) = ? AND is_viral = 1) + 
          (SELECT COUNT(*) FROM tweets WHERE date(published_at) = ? AND is_viral = 1) as today_viral
      `, [today, today, today, today], (err, row) => resolve(row));
    });

    // 2. Get Top 10-15 Content
    // We combine videos and tweets, prioritize is_viral, then viral_ratio
    const items = await new Promise((resolve) => {
      db.all(`
        SELECT * FROM (
          SELECT 'youtube' as platform, v.creator_id, c.name as creator_name, v.title as content, 
                 v.view_count, v.like_count, 0 as retweet_count, v.url, v.is_viral, v.viral_ratio, v.published_at
          FROM videos v JOIN creators c ON v.creator_id = c.id
          WHERE date(v.published_at) = ?
          UNION ALL
          SELECT 'x' as platform, t.creator_id, c.name as creator_name, t.text as content, 
                 t.view_count, t.like_count, t.retweet_count, t.url, t.is_viral, t.viral_ratio, t.published_at
          FROM tweets t JOIN creators c ON t.creator_id = c.id
          WHERE date(t.published_at) = ?
        )
        ORDER BY is_viral DESC, viral_ratio DESC, published_at DESC
        LIMIT 15
      `, [today, today], (err, rows) => resolve(rows || []));
    });

    if (items.length === 0) return;

    // 3. Format Feishu Card
    const card = {
      config: { wide_screen_mode: true },
      header: {
        template: "blue",
        title: { content: `📊 AI达人内容日报 · ${dateStr}`, tag: "plain_text" }
      },
      elements: [
        {
          tag: "div",
          text: {
            content: `监控达人：**${stats.total_creators}个** | 今日新增：**${stats.today_new}条** | 🔥爆款：**${stats.today_viral}条**`,
            tag: "lark_md"
          }
        },
        { tag: "hr" }
      ]
    };

    items.forEach((item, index) => {
      let itemMd = "";
      if (item.platform === 'youtube') {
        const viralIcon = item.is_viral ? `🔥 **${item.viral_ratio.toFixed(1)}x** | ` : "📌 ";
        itemMd = `${viralIcon}YouTube · @${item.creator_name}\n**标题：**${item.content}\n▶ ${item.view_count.toLocaleString()} 播放  👍 ${item.like_count.toLocaleString()}\n🔗 [点击观看](${item.url})`;
      } else {
        const viralIcon = item.is_viral ? `🔥 **${item.viral_ratio.toFixed(1)}x** | ` : "📌 ";
        const shortContent = item.content.length > 150 ? item.content.substring(0, 150) + "..." : item.content;
        itemMd = `${viralIcon}X · @${item.creator_name}\n**内容：**${shortContent}\n👍 ${item.like_count.toLocaleString()}  🔁 ${item.retweet_count.toLocaleString()}  ▶ ${item.view_count.toLocaleString()}\n🔗 [查看推文](${item.url})`;
      }

      card.elements.push({ tag: "div", text: { content: itemMd, tag: "lark_md" } });
      if (index < items.length - 1) {
        card.elements.push({ tag: "hr" });
      }
    });

    // 4. Send Webhook
    await axios.post(webhookUrl, {
      msg_type: "interactive",
      card: card
    });

    console.log('Feishu notification sent successfully');
  } catch (err) {
    console.error('Error sending Feishu notification:', err.message);
  }
}

// Schedule cron job: Every day at 08:00
cron.schedule('0 8 * * *', () => {
  console.log('Running daily scheduled full scrape at 08:00');
  runFullScrape();
});

app.post('/api/creators/:id/scrape', async (req, res) => {
  const { id } = req.params;
  const apiKey = await getApiKey();

  if (!apiKey) {
    return res.status(400).json({ error: 'ScrapeCreators API Key not found in settings' });
  }

  db.get('SELECT * FROM creators WHERE id = ?', [id], async (err, creator) => {
    if (err || !creator) {
      return res.status(404).json({ error: 'Creator not found' });
    }

    const result = await performScrape(creator, apiKey);
    if (result.success) {
      res.json({ success: true, status: 'completed' });
    } else {
      res.status(500).json({ error: 'Scrape failed: ' + result.error });
    }
  });
});

app.post('/api/scrape/all', async (req, res) => {
  const apiKey = await getApiKey();
  if (!apiKey) {
    return res.status(400).json({ error: 'ScrapeCreators API Key not found in settings' });
  }

  db.all('SELECT * FROM creators', async (err, creators) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }

    let successCount = 0;
    let failCount = 0;
    let errors = [];

    for (const creator of creators) {
      const result = await performScrape(creator, apiKey);
      if (result.success) {
        successCount++;
      } else {
        failCount++;
        errors.push(`${creator.name}: ${result.error}`);
      }
    }

    // Record to fetch_logs
    db.run('INSERT INTO fetch_logs (success_count, fail_count, error_messages) VALUES (?, ?, ?)', 
      [successCount, failCount, errors.join('\n')], 
      async (logErr) => {
        if (logErr) console.error('Error writing fetch_logs:', logErr);
        await sendFeishuNotification();
        res.json({ success: true, successCount, failCount });
      }
    );
  });
});

// Content Query API
app.get('/api/content', (req, res) => {
  const { creator_id, platform, date, is_viral } = req.query;
  
  let queries = [];
  let params = [];

  // YouTube Query
  if (!platform || platform === 'youtube') {
    let sql = `
      SELECT 'youtube' as platform, v.id, v.creator_id, c.name as creator_name, v.title as content, 
             v.view_count, v.like_count, 0 as retweet_count, v.url, v.is_viral, v.viral_ratio, v.published_at
      FROM videos v JOIN creators c ON v.creator_id = c.id
      WHERE 1=1
    `;
    if (creator_id) { sql += ` AND v.creator_id = ?`; params.push(creator_id); }
    if (date) { sql += ` AND date(v.published_at) = ?`; params.push(date); }
    if (is_viral) { sql += ` AND v.is_viral = 1`; }
    queries.push(sql);
  }

  // X Query
  if (!platform || platform === 'x') {
    let sql = `
      SELECT 'x' as platform, t.id, t.creator_id, c.name as creator_name, t.text as content, 
             t.view_count, t.like_count, t.retweet_count, t.url, t.is_viral, t.viral_ratio, t.published_at
      FROM tweets t JOIN creators c ON t.creator_id = c.id
      WHERE 1=1
    `;
    // We need to match params count for each union part or use a different approach.
    // To keep it simple, let's rebuild params for the whole UNION.
    if (creator_id) { sql += ` AND t.creator_id = ?`; }
    if (date) { sql += ` AND date(t.published_at) = ?`; }
    if (is_viral) { sql += ` AND t.is_viral = 1`; }
    queries.push(sql);
  }

  // Final Params: if both platforms, we need to repeat creator_id and date in params
  let finalParams = [];
  if (!platform) {
    if (creator_id) finalParams.push(creator_id);
    if (date) finalParams.push(date);
    if (creator_id) finalParams.push(creator_id);
    if (date) finalParams.push(date);
  } else {
    if (creator_id) finalParams.push(creator_id);
    if (date) finalParams.push(date);
  }

  const finalSql = `${queries.join(' UNION ALL ')} ORDER BY published_at DESC LIMIT 100`;

  db.all(finalSql, finalParams, (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json({ content: rows });
  });
});

// Stats API
app.get('/api/stats', (req, res) => {
  const statsSql = `
    SELECT 
      (SELECT COUNT(*) FROM creators) as total_creators,
      (SELECT COUNT(*) FROM videos) + (SELECT COUNT(*) FROM tweets) as total_content,
      (SELECT COUNT(*) FROM videos WHERE is_viral = 1) + (SELECT COUNT(*) FROM tweets WHERE is_viral = 1) as total_viral,
      (SELECT COUNT(*) FROM fetch_logs) as total_fetches
  `;
  
  const platformSql = `
    SELECT 'youtube' as platform, COUNT(*) as count FROM videos
    UNION ALL
    SELECT 'x' as platform, COUNT(*) as count FROM tweets
  `;

  const recentViralSql = `
    SELECT * FROM (
      SELECT 'youtube' as platform, v.creator_id, c.name as creator_name, v.title as content, v.viral_ratio, v.published_at
      FROM videos v JOIN creators c ON v.creator_id = c.id WHERE v.is_viral = 1
      UNION ALL
      SELECT 'x' as platform, t.creator_id, c.name as creator_name, t.text as content, t.viral_ratio, t.published_at
      FROM tweets t JOIN creators c ON t.creator_id = c.id WHERE t.is_viral = 1
    ) ORDER BY published_at DESC LIMIT 5
  `;

  db.get(statsSql, [], (err, general) => {
    if (err) return res.status(500).json({ error: err.message });
    
    db.all(platformSql, [], (err2, platforms) => {
      if (err2) return res.status(500).json({ error: err2.message });
      
      db.all(recentViralSql, [], (err3, recentViral) => {
        if (err3) return res.status(500).json({ error: err3.message });
        
        res.json({
          general,
          platforms,
          recentViral
        });
      });
    });
  });
});

// Creator Detail API
app.get('/api/creators/:id/details', (req, res) => {
  const { id } = req.params;
  
  const creatorSql = `SELECT * FROM creators WHERE id = ?`;
  const followerSql = `SELECT * FROM follower_snapshots WHERE creator_id = ? ORDER BY snapshot_date ASC`;
  const contentSql = `
    SELECT * FROM (
      SELECT 'youtube' as platform, id, title as content, view_count, like_count, is_viral, viral_ratio, published_at FROM videos WHERE creator_id = ?
      UNION ALL
      SELECT 'x' as platform, id, text as content, view_count, like_count, is_viral, viral_ratio, published_at FROM tweets WHERE creator_id = ?
    ) ORDER BY published_at DESC LIMIT 50
  `;

  db.get(creatorSql, [id], (err, creator) => {
    if (err || !creator) return res.status(404).json({ error: 'Creator not found' });
    
    db.all(followerSql, [id], (err2, followers) => {
      if (err2) return res.status(500).json({ error: err2.message });
      
      db.all(contentSql, [id, id], (err3, content) => {
        if (err3) return res.status(500).json({ error: err3.message });
        
        res.json({
          creator,
          followers,
          content
        });
      });
    });
  });
});

app.get('/', (req, res) => {
  res.send('API is running...');
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
