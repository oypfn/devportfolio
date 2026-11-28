package main

import (
	"container/heap"
	"encoding/csv"
	"fmt"
	"io"
	"strconv"
	"strings"
)

type Edge struct {
	to      string
	minutes int
}

type Graph map[string][]Edge

type Route struct {
	Stops   []string `json:"stops"`
	Minutes int      `json:"minutes"`
}

func readGraph(input io.Reader) (Graph, error) {
	reader := csv.NewReader(input)
	reader.FieldsPerRecord = 3
	header, err := reader.Read()
	if err != nil {
		return nil, fmt.Errorf("read CSV header: %w", err)
	}
	header[0] = strings.TrimPrefix(header[0], "\uFEFF")
	if header[0] != "from" || header[1] != "to" || header[2] != "minutes" {
		return nil, fmt.Errorf("expected CSV header from,to,minutes")
	}
	graph := make(Graph)
	for {
		record, err := reader.Read()
		if err == io.EOF {
			return graph, nil
		}
		if err != nil {
			return nil, fmt.Errorf("read edge: %w", err)
		}
		from, to := strings.TrimSpace(record[0]), strings.TrimSpace(record[1])
		minutes, err := strconv.Atoi(strings.TrimSpace(record[2]))
		if from == "" || to == "" || from == to || err != nil || minutes < 1 || minutes > 1440 {
			line, _ := reader.FieldPos(0)
			return nil, fmt.Errorf("line %d: use two distinct stops and a duration of 1–1440 minutes", line)
		}
		graph[from] = append(graph[from], Edge{to, minutes})
		if _, exists := graph[to]; !exists {
			graph[to] = nil
		}
	}
}

type visit struct {
	stop    string
	minutes int
	hops    int
}

type frontier []visit

func (f frontier) Len() int        { return len(f) }
func (f frontier) Swap(i, j int)   { f[i], f[j] = f[j], f[i] }
func (f *frontier) Push(value any) { *f = append(*f, value.(visit)) }
func (f *frontier) Pop() any {
	queue := *f
	last := len(queue) - 1
	value := queue[last]
	queue[last] = visit{}
	*f = queue[:last]
	return value
}

func (f frontier) Less(i, j int) bool {
	a, b := f[i], f[j]
	if a.minutes != b.minutes {
		return a.minutes < b.minutes
	}
	if a.hops != b.hops {
		return a.hops < b.hops
	}
	return a.stop < b.stop
}

func (graph Graph) fastestRoute(from, to string) (Route, bool) {
	first := visit{stop: from}
	queue := &frontier{first}
	best := map[string]visit{from: first}
	parent := make(map[string]string)
	for queue.Len() > 0 {
		current := heap.Pop(queue).(visit)
		if current != best[current.stop] {
			continue
		}
		if current.stop == to {
			stops := make([]string, current.hops+1)
			for i, stop := current.hops, to; i >= 0; i-- {
				stops[i] = stop
				stop = parent[stop]
			}
			return Route{Stops: stops, Minutes: current.minutes}, true
		}
		for _, edge := range graph[current.stop] {
			next := visit{edge.to, current.minutes + edge.minutes, current.hops + 1}
			previous, exists := best[next.stop]
			if exists && (previous.minutes < next.minutes ||
				previous.minutes == next.minutes && previous.hops <= next.hops) {
				continue
			}
			best[next.stop] = next
			parent[next.stop] = current.stop
			heap.Push(queue, next)
		}
	}
	return Route{}, false
}
