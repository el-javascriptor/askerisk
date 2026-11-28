from flask import Flask, request, Response, jsonify
from flask_cors import CORS
from main import stream_response
from helpers.app_launcher import get_apps, find_apps, launch_app

# initialize as CORS server
app = Flask(__name__)
CORS(app)


# Generate a response from Google Gemini
@app.route('/api/gen-gemini-response', methods=['GET'])
def gen_gemini_response() -> Response:
    
    prompt = request.args.get("prompt", "")
    clear  = True if request.args.get("clear_history") == "true" else False
    stream = stream_response(prompt, 'gemini', clear)

    return Response(stream, mimetype="text/event-stream")


# Generate a response from Ollama
@app.route('/api/gen-ollama-response', methods=['GET'])
def gen_ollama_response() -> Response:
    
    prompt = request.args.get("prompt", "")
    clear  = True if request.args.get("clear_history") == "true" else False
    stream = stream_response(prompt, 'ollama', clear)

    return Response(stream, mimetype="text/event-stream")


# List every app that /open can launch
@app.route('/api/apps', methods=['GET'])
def list_apps() -> Response:
    return jsonify(get_apps())


# Open an app by name. Opens only on exactly one match; otherwise returns
# the candidates so the UI can show them.
@app.route('/api/open-app', methods=['GET'])
def open_app() -> Response:

    query   = request.args.get("name", "")
    matches = find_apps(query) if query else []

    if len(matches) != 1:
        return jsonify({"opened": None, "matches": matches})

    try:
        launch_app(matches[0])
    except Exception as e:
        return jsonify({"opened": None, "matches": [], "error": f"{e}"})

    return jsonify({"opened": matches[0], "matches": matches})


if __name__ == "__main__":
    app.run(debug=False, port=5000)
