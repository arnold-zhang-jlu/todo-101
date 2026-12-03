import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { requestTodos } from './api.js';
import { printVersion } from './version.js';
import './style.css';

function App() {
  const [todos, setTodos] = useState([]);
  const [title, setTitle] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const requestInFlight = useRef(false);

  async function perform(label, action) {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setPending(label);
    setError('');
    try {
      await action();
    } catch (failure) {
      setError(failure.message || '操作失败，请重试。');
    } finally {
      requestInFlight.current = false;
      setPending('');
    }
  }

  function loadTodos() {
    return perform('load', async () => {
      setTodos(await requestTodos());
      setLoaded(true);
    });
  }

  useEffect(() => { loadTodos(); }, []);

  function addTodo(event) {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || [...trimmedTitle].length > 200) {
      setError('请输入 1–200 个字符的待办事项。');
      return;
    }
    return perform('add', async () => {
      const todo = await requestTodos('', {
        method: 'POST', body: JSON.stringify({ title: trimmedTitle }),
      });
      setTodos((current) => [todo, ...current].sort((first, second) => second.id - first.id));
      setTitle('');
    });
  }

  function toggleTodo(todo) {
    return perform('toggle-' + todo.id, async () => {
      const updated = await requestTodos('/' + todo.id, {
        method: 'PATCH', body: JSON.stringify({ completed: !todo.completed }),
      });
      setTodos((current) => current.map((item) => item.id === updated.id ? updated : item));
    });
  }

  function deleteTodo(todo) {
    return perform('delete-' + todo.id, async () => {
      await requestTodos('/' + todo.id, { method: 'DELETE' });
      setTodos((current) => current.filter((item) => item.id !== todo.id));
    });
  }

  const disabled = Boolean(pending) || !loaded;
  return (
    <main className="todo-app">
      <header><p className="eyebrow">把今天安排得简单一点</p><h1>我的待办</h1></header>
      <section className="card" aria-label="待办事项" aria-busy={Boolean(pending)}>
        <form onSubmit={addTodo}>
          <label htmlFor="todo-title">添加一件要做的事</label>
          <div className="input-row">
            <input id="todo-title" value={title} onChange={(event) => setTitle(event.target.value)}
              placeholder="例如：读完一章书" disabled={disabled} autoComplete="off" />
            <button type="submit" disabled={disabled || !title.trim()}>{pending === 'add' ? '添加中…' : '添加'}</button>
          </div>
          <p className="hint">最多 200 个字符，完成后勾选即可。</p>
        </form>
        {error && <div className="error" role="alert">{error}</div>}
        <div className="status" role="status" aria-live="polite">
          {pending === 'load' ? '正在加载待办…' : pending ? '正在保存…' : ''}
        </div>
        {!loaded && !pending && <button className="retry" onClick={loadTodos}>重新加载</button>}
        {loaded && todos.length === 0 && <div className="empty"><p>还没有待办事项</p><span>从一件小事开始吧。</span></div>}
        {loaded && todos.length > 0 && <ul className="todo-list">
          {todos.map((todo) => <li key={todo.id}>
            <label className={'todo-item' + (todo.completed ? ' completed' : '')}>
              <input type="checkbox" checked={todo.completed} disabled={disabled} onChange={() => toggleTodo(todo)} />
              <span>{todo.title}</span>
            </label>
            <button className="delete" type="button" disabled={disabled} aria-label={'删除：' + todo.title}
              onClick={() => deleteTodo(todo)}>{pending === 'delete-' + todo.id ? '删除中…' : '删除'}</button>
          </li>)}
        </ul>}
      </section>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
printVersion();
