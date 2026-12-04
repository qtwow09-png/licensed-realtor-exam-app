import asyncio,json
import os
from playwright.async_api import async_playwright
async def main():
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox'])
  page=await browser.new_page(viewport={'width':390,'height':844},device_scale_factor=1)
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  await page.clock.set_fixed_time(1796137200000)
  await page.goto('http://127.0.0.1:8875/math.html')
  await page.wait_for_url('**/math/')
  await page.goto('http://127.0.0.1:8875/')
  await page.get_by_role('button',name='오답노트',exact=True).click()
  await page.get_by_role('heading',name='자주 틀리는 문제와 유형부터',exact=False).first.wait_for()
  await page.reload()
  await page.get_by_role('link',name='초등 수학',exact=False).click()
  await page.get_by_role('button',name='오늘의 10문제 시작').click()
  await page.get_by_role('button',name='정답 확인',exact=True).click()
  await page.wait_for_function("document.getElementById('error')?.textContent.length > 0")
  await page.get_by_label('전체 양',exact=True).fill('18')
  await page.get_by_label('고른 묶음 수',exact=True).fill('2')
  await page.get_by_label('전체 묶음 수',exact=True).fill('3')
  assert await page.locator('.frac .top').first.evaluate('(e)=>getComputedStyle(e).borderBottomWidth')=='2px'
  await page.screenshot(path='/tmp/math-input.png',full_page=True)
  logs=[]
  for day in range(3):
   if day:
    await page.clock.set_fixed_time(1796137200000+86400000*day)
    await page.reload();await page.get_by_role('button',name='오늘의 10문제 시작').click()
   await page.get_by_text('1 / 10',exact=True).wait_for()
   session=await page.evaluate("JSON.parse(localStorage.getItem('math4sooa.fractions.v1')).sessions.at(-1)")
   logs.append({'round':session['round'],'types':[q['type'] for q in session['questions']],'written':[i+1 for i,q in enumerate(session['questions']) if q['format']=='written']})
   for i in range(10):
    await page.get_by_text(f'{i+1} / 10',exact=True).wait_for()
    q=session['questions'][i]
    for f in q['fields']:
     value=str(f['value'])
     if q['type']=='quantity' and day<2 and f==q['fields'][-1]:value='999'
     if f['key']=='choice':await page.locator(f'[data-choice="{value}"]').click()
     else:await page.get_by_label(f['label'],exact=True).fill(value)
    await page.get_by_role('button',name='정답 확인',exact=True).click()
    await page.locator('.feedback').wait_for()
    if i==0 and day==0:
     await page.screenshot(path='/tmp/math-feedback.png',full_page=True)
     before=await page.evaluate("localStorage.getItem('math4sooa.fractions.v1')")
     await page.reload();await page.get_by_role('button',name='이어서 풀기').click()
     assert before==await page.evaluate("localStorage.getItem('math4sooa.fractions.v1')")
    await page.get_by_role('button',name='오늘의 결과 보기' if i==9 else '다음 문제',exact=True).click()
   assert '오늘은 10문제를' in await page.locator('h1').inner_text()
   await page.reload();assert await page.get_by_role('button',name='오늘의 10문제 시작').count()==0
  assert logs[2]['types'].count('quantity')==3
  assert not errors,errors
  assert await page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print(json.dumps({'status':'PASS','sessions':logs,'errors':errors},ensure_ascii=False,indent=2))
  open('/tmp/math-browser-result.json','w').write(json.dumps(logs,ensure_ascii=False,indent=2))
  await browser.close()
asyncio.run(main())
