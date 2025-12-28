package main

import (
	"encoding/json"
	"fmt"
	"io"
	"log"
	"net/http"
)

// EventData represents the structure of the log data
type EventData map[string]interface{}

func main() {
	http.HandleFunc("/log", handleLog)

	port := ":8080"
	fmt.Printf("Log Collector started on http://localhost%s/log\n", port)
	if err := http.ListenAndServe(port, nil); err != nil {
		log.Fatal(err)
	}
}

func handleLog(w http.ResponseWriter, r *http.Request) {
	// 1. CORS Headers - Allow requests from any origin
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
	w.Header().Set("Access-Control-Allow-Headers", "Content-Type")

	// 2. Handle Preflight OPTIONS request
	if r.Method == http.MethodOptions {
		w.WriteHeader(http.StatusOK)
		return
	}

	var rawData []byte
	var err error

	// 3. Extract data based on request method
	if r.Method == http.MethodGet {
		// Handle 'image' send_type
		// Data is passed as a query parameter named 'data'
		dataParam := r.URL.Query().Get("data")
		if dataParam == "" {
			http.Error(w, "Missing 'data' parameter", http.StatusBadRequest)
			return
		}

		// The SDK sends data URI encoded, net/http automatically decodes query params.
		rawData = []byte(dataParam)

	} else if r.Method == http.MethodPost {
		// Handle 'ajax' or 'beacon' send_type
		// Data is in the request body
		rawData, err = io.ReadAll(r.Body)
		if err != nil {
			http.Error(w, "Failed to read body", http.StatusInternalServerError)
			return
		}
		defer r.Body.Close()
	} else {
		http.Error(w, "Method not supported", http.StatusMethodNotAllowed)
		return
	}

	// 4. Parse and Process Data
	var event EventData
	if err := json.Unmarshal(rawData, &event); err != nil {
		fmt.Printf("Error parsing JSON: %v\nRaw Data: %s\n", err, string(rawData))
		w.WriteHeader(http.StatusOK)
		return
	}

	// Pretty print for debugging
	prettyJSON, _ := json.MarshalIndent(event, "", "  ")
	fmt.Printf("Received Event:\n%s\n----------------------------------------\n", string(prettyJSON))

	// 5. Response
	w.WriteHeader(http.StatusOK)
	w.Write([]byte("success"))
}
