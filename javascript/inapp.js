// In-app messaging and inbox demo. Uses only the public @zixflow/analytics-browser API:
// the 'Zixflow In-App Plugin' integration option and analytics.inbox().
;(function () {
  var STORAGE_KEY = 'zixflow-inapp-config'
  var PLUGIN_NAME = 'Zixflow In-App Plugin'
  var logEl = document.querySelector('#log')
  var analytics = null
  var currentMessage = null
  var unsubscribe = null

  function log(message) {
    var stamp = new Date().toLocaleTimeString()
    logEl.textContent += '[' + stamp + '] ' + message + '\n'
    logEl.scrollTop = logEl.scrollHeight
  }

  function errorText(err) {
    return err instanceof Error ? err.message : String(err)
  }

  // Plugin settings are read once, when AnalyticsBrowser.load runs, so changes are
  // stored and the page reloads instead of mutating a running SDK.
  function loadConfig() {
    var defaults = Object.assign(
      { env: 'prod', colorScheme: 'default', anonymous: false },
      window.ZIXFLOW_INAPP
    )
    try {
      return Object.assign(
        defaults,
        JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}')
      )
    } catch (e) {
      return defaults
    }
  }

  var config = loadConfig()

  function changeConfig(patch) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(Object.assign({}, config, patch)))
    window.location.reload()
  }

  function onEvent(event) {
    var detail = event.detail || {}
    if (event.type === 'in-app:message-opened') {
      currentMessage = detail.message || null
    } else if (event.type === 'in-app:message-dismissed') {
      currentMessage = null
    }
    var info = Object.assign({}, detail)
    delete info.message
    log(event.type + ' ' + JSON.stringify(info))
  }

  // Passed to AnalyticsBrowser.load as options.integrations.
  function integrations() {
    var integration = {}
    integration[PLUGIN_NAME] = {
      _env: config.env,
      _logging: true,
      anonymousInApp: config.anonymous,
      colorScheme: config.colorScheme,
      // Receives in-app:message-opened | -dismissed | -error | -action and the
      // in-app-inbox:* events as CustomEvents.
      events: onEvent,
    }
    return integration
  }

  function topics() {
    return document
      .querySelector('#inbox-topics')
      .value.split(',')
      .map(function (t) {
        return t.trim()
      })
      .filter(Boolean)
  }

  function inbox() {
    if (!analytics || typeof analytics.inbox !== 'function') {
      throw new Error('In-app plugin is not loaded')
    }
    return analytics.inbox.apply(analytics, topics())
  }

  function run(label, fn) {
    return Promise.resolve()
      .then(fn)
      .then(function () {
        log(label)
      })
      .catch(function (err) {
        log('Error: ' + errorText(err))
        console.error(err)
      })
  }

  function button(text, className, onClick) {
    var b = document.createElement('button')
    b.type = 'button'
    b.textContent = text
    if (className) b.className = className
    b.addEventListener('click', onClick)
    return b
  }

  function render(messages) {
    var list = document.querySelector('#inbox-list')
    var unopened = messages.filter(function (m) {
      return !m.opened
    }).length
    document.querySelector('#inbox-count').textContent =
      messages.length + ' total · ' + unopened + ' unopened'
    list.textContent = ''
    messages.forEach(function (m) {
      var li = document.createElement('li')
      if (!m.opened) li.className = 'unopened'

      var head = document.createElement('div')
      var type = document.createElement('strong')
      type.textContent = m.type || 'message'
      var meta = document.createElement('span')
      meta.className = 'meta'
      meta.textContent =
        ' ' +
        (m.opened ? 'opened' : 'unopened') +
        ' · topics: ' +
        (m.topics.join(', ') || 'none') +
        ' · sent ' +
        m.sentAt.toLocaleString()
      var id = document.createElement('div')
      id.className = 'meta'
      id.textContent = m.messageId
      head.append(type, meta, id)

      var actions = document.createElement('div')
      actions.className = 'grid'
      actions.append(
        button('Mark opened', '', function () {
          run('markOpened ' + m.messageId, function () {
            return m.markOpened()
          })
        }),
        button('Mark unopened', 'secondary', function () {
          run('markUnopened ' + m.messageId, function () {
            return m.markUnopened()
          })
        }),
        button('Track click', 'secondary', function () {
          run('trackClick ' + m.messageId, function () {
            return m.trackClick('example-action')
          })
        }),
        button('Delete', 'danger', function () {
          run('delete ' + m.messageId, function () {
            return m.markDeleted()
          })
        })
      )
      li.append(head, actions)
      list.append(li)
    })
  }

  function refresh() {
    return Promise.resolve()
      .then(function () {
        var api = inbox()
        return Promise.all([api.messages(), api.total(), api.totalUnopened()])
      })
      .then(function (result) {
        render(result[0])
        log('inbox: ' + result[1] + ' messages, ' + result[2] + ' unopened')
      })
      .catch(function (err) {
        log('Error: ' + errorText(err))
        console.error(err)
      })
  }

  // Keep the list in sync: the SDK calls back whenever the inbox changes.
  function subscribe() {
    if (unsubscribe) unsubscribe()
    unsubscribe = null
    try {
      unsubscribe = inbox().onUpdates(render)
    } catch (err) {
      log('Error: ' + errorText(err))
    }
    return refresh()
  }

  function attach(instance) {
    analytics = instance
    log(
      'in-app plugin: env=' +
        config.env +
        ' colorScheme=' +
        config.colorScheme +
        ' anonymous=' +
        config.anonymous
    )
    void subscribe()
  }

  document.querySelector('#inapp-env').value = config.env
  document.querySelector('#inapp-scheme').value = config.colorScheme
  document.querySelector('#inapp-anonymous').checked = !!config.anonymous

  document.querySelector('#inapp-env').addEventListener('change', function (e) {
    changeConfig({ env: e.target.value })
  })
  document.querySelector('#inapp-scheme').addEventListener('change', function (e) {
    changeConfig({ colorScheme: e.target.value })
  })
  document.querySelector('#inapp-anonymous').addEventListener('change', function (e) {
    changeConfig({ anonymous: e.target.checked })
  })
  // Only affects colorScheme 'auto', which follows the page's CSS color-scheme.
  document
    .querySelector('#inapp-page-scheme')
    .addEventListener('change', function (e) {
      document.documentElement.style.colorScheme = e.target.value
    })
  document.querySelector('#inbox-topics').addEventListener('change', function () {
    void subscribe()
  })

  document.querySelectorAll('[data-inapp]').forEach(function (el) {
    el.addEventListener('click', function () {
      if (!analytics) {
        log('SDK not ready')
        return
      }
      switch (el.getAttribute('data-inapp')) {
        case 'page': {
          var route = document.querySelector('#inapp-route').value
          // The plugin uses the page name (falling back to the URL) as the route
          // that the message page rules are matched against.
          run('page: ' + route, function () {
            return analytics.page(route)
          })
          break
        }
        case 'dismiss':
          if (!currentMessage) {
            log('no message is showing')
            break
          }
          run('dismiss current message', function () {
            currentMessage.dismiss()
            currentMessage = null
          })
          break
        case 'refresh':
          void refresh()
          break
      }
    })
  })

  window.ZixflowInApp = { integrations: integrations, attach: attach }
})()
