"""Exercise a running Profile Signal server with Python 3's standard library."""
import http.client
import json
import unittest


class ProfileSignalTests(unittest.TestCase):
    def request(self, path, method='GET', headers=None):
        conn = http.client.HTTPConnection('127.0.0.1', 4317, timeout=3)
        try:
            conn.request(method, path, headers=headers or {})
            response = conn.getresponse()
            return response.status, dict(response.getheaders()), response.read()
        finally:
            conn.close()

    def test_page_assets_and_policy(self):
        for url, mime in [('/', 'text/html'), ('/app.js', 'text/javascript'), ('/style.css', 'text/css')]:
            with self.subTest(url=url):
                code, headers, body = self.request(url)
                self.assertEqual(code, 200)
                self.assertTrue(headers['Content-Type'].startswith(mime))
                self.assertEqual(int(headers['Content-Length']), len(body))
                self.assertIn('frame-ancestors', headers['Content-Security-Policy'])

    def test_score_examples(self):
        for data, expected in [
            ('0,0,0,0,0,0,0', [0, 0, 0, 0, 0]),
            ('1,1,1,20,20,20,20', [100, 25, 25, 30, 20]),
            ('1,1,0,5,3,2,2', [71, 20, 25, 16, 10]),
            ('1,0,1,1,1,0,0', [24, 15, 5, 4, 0]),
        ]:
            with self.subTest(metrics=data):
                code, _, body = self.request('/score?metrics=' + data)
                self.assertEqual(code, 200)
                score = json.loads(body)
                self.assertEqual([score[key] for key in ('total', 'profile', 'projects', 'documentation', 'recent')], expected)

    def test_rejects_invalid_metrics(self):
        for data in ['', '0,0', '0,0,0,0,0,0,0,0', '2,0,0,0,0,0,0',
                     '0,0,0,21,0,0,0', '0,0,0,0,1,0,0', '0,0,0,0,0,1,0',
                     '0,0,0,0,0,0,1', '0,-1,0,0,0,0,0', '0,0,0,0,0,0,%30']:
            with self.subTest(metrics=data):
                self.assertEqual(self.request('/score?metrics=' + data)[0], 400)

    def test_routes_and_host(self):
        self.assertEqual(self.request('/missing')[0], 404)
        self.assertEqual(self.request('/../../etc/passwd')[0], 404)
        self.assertEqual(self.request('/', method='POST')[0], 405)
        self.assertEqual(self.request('/', headers={'Host': 'example.invalid'})[0], 400)


if __name__ == '__main__':
    unittest.main()
