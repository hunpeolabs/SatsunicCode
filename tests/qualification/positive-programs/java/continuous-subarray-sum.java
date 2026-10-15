import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
long k=Math.abs(num(d.get("k"))),sum=0;Map<Long,Integer>first=new HashMap<>();first.put(0L,-1);long[]a=arr(d.get("values"));for(int i=0;i<a.length;i++){sum+=a[i];long mod=k==0?sum:Math.floorMod(sum,k);Integer j=first.get(mod);if(j!=null){if(i-j>=2)return true;}else first.put(mod,i);}return false;
    }
}
