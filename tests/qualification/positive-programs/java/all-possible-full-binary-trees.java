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
int n=(int)num(d.get("n"));Map<Integer,List<String>>memo=new HashMap<>();class Build{List<String>go(int count){if(count==1)return Arrays.asList("0,#,#");List<String>out=new ArrayList<>();if(count%2==0)return out;if(memo.containsKey(count))return memo.get(count);for(int l=1;l<count;l+=2)for(String a:go(l))for(String b:go(count-l-1))out.add("0,"+a+","+b);memo.put(count,out);return out;}}return new Build().go(n);
    }
}
