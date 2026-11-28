package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"os"
	"strings"
)

func run(args []string, output, errors io.Writer) int {
	flags := flag.NewFlagSet("ruta", flag.ContinueOnError)
	flags.SetOutput(errors)
	path := flags.String("red", "examples/red.csv", "archivo CSV con las conexiones")
	asJSON := flags.Bool("json", false, "mostrar la ruta en JSON")
	flags.Usage = func() {
		fmt.Fprintln(errors, "Uso: ruta [-red archivo.csv] [-json] origen destino")
		flags.PrintDefaults()
	}
	if err := flags.Parse(args); err != nil {
		if err == flag.ErrHelp {
			return 0
		}
		return 2
	}
	if flags.NArg() != 2 {
		flags.Usage()
		return 2
	}
	input, err := os.Open(*path)
	if err != nil {
		fmt.Fprintln(errors, err)
		return 2
	}
	defer input.Close()
	graph, err := readGraph(input)
	if err != nil {
		fmt.Fprintln(errors, err)
		return 2
	}
	from, to := flags.Arg(0), flags.Arg(1)
	for _, stop := range []string{from, to} {
		if _, exists := graph[stop]; !exists {
			fmt.Fprintf(errors, "Parada desconocida: %q\n", stop)
			return 2
		}
	}
	route, found := graph.fastestRoute(from, to)
	if !found {
		fmt.Fprintf(errors, "No hay una conexión de %q a %q.\n", from, to)
		return 1
	}
	if *asJSON {
		if err := json.NewEncoder(output).Encode(route); err != nil {
			fmt.Fprintln(errors, err)
			return 2
		}
	} else if _, err := fmt.Fprintf(output, "%s · %d min\n", strings.Join(route.Stops, " → "), route.Minutes); err != nil {
		fmt.Fprintln(errors, err)
		return 2
	}
	return 0
}

func main() {
	os.Exit(run(os.Args[1:], os.Stdout, os.Stderr))
}
