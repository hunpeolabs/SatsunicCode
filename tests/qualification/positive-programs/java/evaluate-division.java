import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static class Rat implements Comparable<Rat>{java.math.BigInteger n,d;Rat(long n,long d){this(java.math.BigInteger.valueOf(n),java.math.BigInteger.valueOf(d));}Rat(java.math.BigInteger n,java.math.BigInteger d){java.math.BigInteger g=n.gcd(d);this.n=n.divide(g);this.d=d.divide(g);}Rat mul(Rat b){return new Rat(n.multiply(b.n),d.multiply(b.d));}Rat inverse(){return new Rat(d,n);}public int compareTo(Rat b){return n.multiply(b.d).compareTo(b.n.multiply(d));}Object json(){return Map.of("numerator",n.toString(),"denominator",d.toString());}}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
Map<String,Map<String,Rat>> a=new HashMap<>();for(Object raw:list(d.get("equations"))){Map<String,Object> e=obj(raw),r=obj(e.get("ratio"));String x=str(e.get("a")),y=str(e.get("b"));Rat w=new Rat(num(r.get("numerator")),num(r.get("denominator")));a.computeIfAbsent(x,k->new LinkedHashMap<>()).put(y,w);a.computeIfAbsent(y,k->new LinkedHashMap<>()).put(x,w.inverse());}List<Object> out=new ArrayList<>();for(Object raw:list(d.get("queries"))){List<Object> query=list(raw);String start=str(query.get(0)),end=str(query.get(1));if(!a.containsKey(start)||!a.containsKey(end)){out.add(null);continue;}Map<String,Rat> found=new HashMap<>();List<String> q=new ArrayList<>();q.add(start);found.put(start,new Rat(1,1));for(int i=0;i<q.size()&&!found.containsKey(end);i++){String u=q.get(i);for(var e:a.get(u).entrySet())if(!found.containsKey(e.getKey())){found.put(e.getKey(),found.get(u).mul(e.getValue()));q.add(e.getKey());}}out.add(found.containsKey(end)?found.get(end).json():null);}return out;
    }
}
