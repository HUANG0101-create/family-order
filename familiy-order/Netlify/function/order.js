// netlify/functions/order.js
// Netlify Function：接收订单 → Server酱推送到爸爸微信

exports.handler = async function (event, context) {
  // 只允许 POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ success: false, error: '只支持 POST' })
    };
  }

  // CORS 头（本地调试有用，线上同域不需要）
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json'
  };

  try {
    const body = JSON.parse(event.body || '{}');
    const { customer, note, items } = body;

    if (!items || items.length === 0) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ success: false, error: '订单为空' })
      };
    }

    // 从 Netlify 环境变量读取 SendKey
    const SENDKEY = process.env.SERVERCHAN_KEY;
    if (!SENDKEY) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: '未配置 SERVERCHAN_KEY 环境变量' })
      };
    }

    // 构建推送内容
    const itemsMd = items.map(i => `- ${i.name} × ${i.quantity}`).join('\n');
    const title = `🍲 新点单：${customer}点了${items.length}道菜`;
    const desp = [
      `### 🍲 新点单来啦`,
      ``,
      `**点单人：** ${customer}`,
      ``,
      `**菜品：**`,
      itemsMd,
      note ? `\n**备注：** ${note}` : '',
      ``,
      `**时间：** ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`,
      ``,
      `---`,
      `来自家庭点餐网页`
    ].filter(Boolean).join('\n');

    // 调用 Server酱 API
    const pushRes = await fetch(`https://sctapi.ftqq.com/${SENDKEY}.send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ title, desp }).toString()
    });

    const pushResult = await pushRes.json();

    if (pushResult.code !== 0) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({
          success: false,
          error: `推送失败：${pushResult.message || '未知错误'}`
        })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true })
    };

  } catch (err) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: err.message || '服务器内部错误' })
    };
  }
};