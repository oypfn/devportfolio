package main

import (
	"bytes"
	"encoding/json"
	"reflect"
	"strings"
	"testing"
)

func TestFastestRouteAndTieBreaking(t *testing.T) {
	graph, err := readGraph(strings.NewReader("from,to,minutes\nA,B,1\nB,C,2\nA,C,3\nC,A,8\n"))
	if err != nil {
		t.Fatal(err)
	}
	route, found := graph.fastestRoute("A", "C")
	if !found || !reflect.DeepEqual(route, Route{[]string{"A", "C"}, 3}) {
		t.Fatalf("got %+v, %v", route, found)
	}
	route, found = graph.fastestRoute("A", "A")
	if !found || !reflect.DeepEqual(route, Route{[]string{"A"}, 0}) {
		t.Fatalf("same stop: %+v, %v", route, found)
	}
	if _, found := graph.fastestRoute("C", "D"); found {
		t.Fatal("found route to unreachable stop")
	}
}

func TestCSVValidation(t *testing.T) {
	for _, input := range []string{
		"a,b,c\nA,B,2\n",
		"from,to,minutes\nA,B,-1\n",
		"from,to,minutes\nA,,3\n",
		"from,to,minutes\nA,A,3\n",
		"from,to,minutes\nA,B\n",
	} {
		if _, err := readGraph(strings.NewReader(input)); err == nil {
			t.Errorf("accepted %q", input)
		}
	}
}

func TestCLI(t *testing.T) {
	var out, errors bytes.Buffer
	if code := run([]string{"-json", "Puerto", "Museo"}, &out, &errors); code != 0 {
		t.Fatalf("code=%d, stdout=%s, stderr=%s", code, &out, &errors)
	}
	var route Route
	if err := json.NewDecoder(&out).Decode(&route); err != nil {
		t.Fatal(err)
	}
	want := Route{[]string{"Puerto", "Mercado", "Estación Central", "Museo"}, 15}
	if !reflect.DeepEqual(route, want) {
		t.Fatalf("got %+v, want %+v", route, want)
	}
	if code := run([]string{"Museo", "Mirador"}, &out, &errors); code != 1 {
		t.Fatalf("unreachable status=%d", code)
	}
	if code := run([]string{"Puerto", "Unknown"}, &out, &errors); code != 2 {
		t.Fatalf("invalid stop status=%d", code)
	}
}
