import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static java.math.BigInteger bi(long x){return java.math.BigInteger.valueOf(x);}
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Object> raw=list(d.get("points"));long[][] a=new long[raw.size()][];for(int i=0;i<a.length;i++)a[i]=arr(raw.get(i));int best=0;for(int i=0;i<a.length;i++){Map<String,Integer> counts=new HashMap<>();int same=1,group=0;for(int j=0;j<a.length;j++)if(i!=j){java.math.BigInteger dx=bi(a[j][0]).subtract(bi(a[i][0])),dy=bi(a[j][1]).subtract(bi(a[i][1]));if(dx.signum()==0&&dy.signum()==0){same++;continue;}java.math.BigInteger gcd=dx.gcd(dy);dx=dx.divide(gcd);dy=dy.divide(gcd);if(dx.signum()<0||dx.signum()==0&&dy.signum()<0){dx=dx.negate();dy=dy.negate();}String key=dx+","+dy;int c=counts.getOrDefault(key,0)+1;counts.put(key,c);group=Math.max(group,c);}best=Math.max(best,same+group);}return best;
    }
}
