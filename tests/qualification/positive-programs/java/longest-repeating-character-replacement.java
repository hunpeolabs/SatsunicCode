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
String s=str(d.get("text"));long k=num(d.get("k"));Map<Character,Integer>c=new HashMap<>();int l=0,most=0,best=0;for(int r=0;r<s.length();r++){char x=s.charAt(r);int n=c.getOrDefault(x,0)+1;c.put(x,n);most=Math.max(most,n);while(r-l+1-most>k){char y=s.charAt(l++);c.put(y,c.get(y)-1);}best=Math.max(best,r-l+1);}return best;
    }
}
