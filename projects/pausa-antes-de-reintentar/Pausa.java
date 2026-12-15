import java.time.*;
import java.time.format.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

class Pausa {
    private static final DateTimeFormatter HTTP_DATE =
        DateTimeFormatter.ofPattern("EEE, dd MMM uuuu HH:mm:ss 'GMT'", Locale.US)
            .withResolverStyle(ResolverStyle.STRICT).withZone(ZoneOffset.UTC);
    record Decision(String tipo, Instant cuando) {}

    static Decision decidir(String metodo, int estado, Instant ahora, Instant limite, String cabecera) {
        if (limite.isBefore(ahora)) return new Decision("FUERA DE PLAZO", null);
        if (!Set.of("GET", "HEAD").contains(metodo)) return new Decision("MÉTODO NO ADMITIDO", null);
        if (estado != 429 && estado != 503) return new Decision("SIN PLAN DE REINTENTO", null);
        if (cabecera == null || cabecera.isBlank()) return new Decision("SIN RETRY-AFTER", null);
        Instant elegible;
        try {
            var valor = cabecera.strip();
            elegible = valor.matches("[0-9]+")
                ? ahora.plusSeconds(Long.parseLong(valor))
                : Instant.from(HTTP_DATE.parse(valor));
        } catch (DateTimeException | ArithmeticException | NumberFormatException e) {
            return new Decision("RETRY-AFTER NO VÁLIDO", null);
        }
        if (elegible.isBefore(ahora)) elegible = ahora;
        if (elegible.isAfter(limite)) return new Decision("FUERA DE PLAZO", elegible);
        return new Decision("A PARTIR DE", elegible);
    }

    private static int n;
    private static void prueba(boolean correct) {
        if (!correct) throw new AssertionError("Prueba " + (n + 1));
        n++;
    }
    static void pruebas() {
        var t = Instant.parse("2026-12-15T10:00:00Z");
        var fin = t.plusSeconds(60);
        prueba(decidir("GET",503,t,fin,"30").equals(new Decision("A PARTIR DE",t.plusSeconds(30))));
        prueba(decidir("HEAD",429,t,fin,"60").cuando().equals(fin));
        prueba(decidir("GET",429,t,fin,"61").tipo().equals("FUERA DE PLAZO"));
        prueba(decidir("GET",503,t,fin,"Tue, 15 Dec 2026 10:00:20 GMT").cuando().equals(t.plusSeconds(20)));
        prueba(decidir("GET",503,t,fin,"Tue, 15 Dec 2026 09:59:00 GMT").cuando().equals(t));
        prueba(decidir("GET",503,t,fin,"Mon, 15 Dec 2026 10:00:20 GMT").tipo().equals("RETRY-AFTER NO VÁLIDO"));
        prueba(decidir("POST",503,t,fin,"20").tipo().equals("MÉTODO NO ADMITIDO"));
        prueba(decidir("GET",404,t,fin,"20").tipo().equals("SIN PLAN DE REINTENTO"));
        prueba(decidir("GET",503,t,fin,"000").cuando().equals(t));
        prueba(decidir("GET",503,t,fin,"-1").tipo().equals("RETRY-AFTER NO VÁLIDO"));
        prueba(decidir("GET",503,t,fin,"9223372036854775807").tipo().equals("RETRY-AFTER NO VÁLIDO"));
        prueba(decidir("GET",503,t,fin," ").tipo().equals("SIN RETRY-AFTER"));
        prueba(decidir("GET",503,t,t.minusSeconds(1),"0").tipo().equals("FUERA DE PLAZO"));
        System.out.println(n + " pruebas correctas.");
    }

    private static void fila(String nombre, String metodo, int estado, Instant t, Instant fin, String h) {
        Decision d = decidir(metodo, estado, t, fin, h);
        System.out.println(nombre + "\t" + d.tipo() + "\t" +
            (d.cuando() == null ? "—" : d.cuando().atOffset(ZoneOffset.UTC).toLocalTime().truncatedTo(ChronoUnit.SECONDS)));
    }

    public static void main(String[] args) {
        if (Arrays.equals(args,new String[]{"--test"})) { pruebas(); return; }
        if (Arrays.equals(args,new String[]{"--demo"})) {
            var t = Instant.parse("2026-12-15T10:00:00Z");
            var fin = t.plusSeconds(60);
            System.out.println("Recepción 10:00 UTC | Límite 10:01 UTC");
            fila("503 · esperar 30 s","GET",503,t,fin,"30");
            fila("429 · esperar 90 s","GET",429,t,fin,"90");
            fila("POST · esperar 30 s","POST",503,t,fin,"30");
            return;
        }
        if (args.length == 5) {
            try {
                fila("Decisión",args[0],Integer.parseInt(args[1]),Instant.parse(args[2]),Instant.parse(args[3]),args[4]);
                return;
            } catch (DateTimeException | NumberFormatException e) {
                System.err.println("Estado o fecha no válido.");
                System.exit(2);
            }
        }
        System.err.println("Uso: java Pausa.java --demo | --test | MÉTODO ESTADO AHORA_UTC LÍMITE_UTC RETRY-AFTER");
        System.exit(2);
    }
}
