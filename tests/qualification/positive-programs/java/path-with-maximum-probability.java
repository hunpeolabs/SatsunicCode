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
int n=(int)num(d.get("n"));Rat[] best=new Rat[n];Arrays.fill(best,new Rat(0,1));best[(int)num(d.get("start"))]=new Rat(1,1);List<long[]> edges=new ArrayList<>();for(Object raw:list(d.get("edges")))edges.add(arr(raw));boolean[] used=new boolean[n];for(int i=0;i<n;i++){int u=-1;for(int v=0;v<n;v++)if(!used[v]&&(u<0||best[v].compareTo(best[u])>0))u=v;used[u]=true;for(long[] e:edges){int v=e[0]==u?(int)e[1]:e[1]==u?(int)e[0]:-1;if(v<0||used[v])continue;Rat candidate=best[u].mul(new Rat(e[2],e[3]));if(candidate.compareTo(best[v])>0)best[v]=candidate;}}return best[(int)num(d.get("end"))].json();
    }
}
